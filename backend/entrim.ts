import type { EntrimConfig } from './config.ts';
export type Picture = { data: string; mimeType: string };
type Message = { role: 'system' | 'user'; content: string | object[] };
type Schema = {
  type: string;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
};

class ProviderError extends Error {
  statusCode: number;
  diag?: string;
  constructor(status: number, diag?: string) {
    super('Entrim request failed');
    this.statusCode = status;
    this.diag = diag;
  }
}

export function issueFor(error: unknown, images = false) {
  const status = (error as { statusCode?: number })?.statusCode;
  if (status === 401 || status === 403)
    return 'Entrim denied access. Check the server key and model permissions.';
  if (status === 402 || status === 429)
    return 'The AI service is busy or out of credits. Try again later.';
  if (status === 404) return 'Entrim could not find the requested model or endpoint.';
  if (images && (status === 400 || status === 415 || status === 422))
    return 'Entrim rejected the image request. Check that the selected model accepts photos.';
  if (status === 413) return 'Select a shorter section or fewer scans.';
  if (status === 408 || status === 504)
    return 'Entrim took too long. Try a shorter section.';
  if (status === 502 || status === 503 || !status)
    return 'Could not reach Entrim. Please try again.';
  if (status === 400 || status === 422)
    return 'Entrim rejected the request. Check access to this model.';
  return 'The assistant could not finish. Try a smaller section or a clearer photo.';
}

// Never forward upstream errors, response headers, reasoning or raw provider output.
async function chat(config: EntrimConfig, messages: Message[], ms: number, maxTokens?: number, concise = false) {
  const { key, baseUrl, model } = config;
  const signal = AbortSignal.timeout(ms);
  try {
    const response = await fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      redirect: 'error',
      signal,
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, ...(maxTokens ? {
        max_tokens: maxTokens,
        ...(model.startsWith('deepseek-ai/DeepSeek-V4') && concise && { thinking: { type: 'disabled' } }),
      } : {}) }),
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      throw new ProviderError(response.status);
    }
    const data = await response.json() as {
      choices?: { finish_reason?: string; message?: { content?: unknown } }[];
      usage?: Record<string, unknown>;
    };
    const choice = data?.choices?.[0];
    const content = choice?.message?.content;
    if (choice?.finish_reason === 'length' || typeof content !== 'string' || !content.trim() ||
        (key.length >= 8 && content.includes(key))) {
      console.error('entrim-diag', JSON.stringify({
        finish: choice?.finish_reason ?? null, contentLen: typeof content === 'string' ? content.length : null,
        usage: data?.usage ?? null, maxTokens: maxTokens ?? null,
      }));
      throw new ProviderError(460, 'chat finish=' + JSON.stringify(choice?.finish_reason ?? null) +
        ' len=' + (typeof content === 'string' ? content.length : 'non-string') +
        ' usage=' + JSON.stringify(data?.usage ?? null));
    }
    return content.trim();
  } catch (err) {
    if (err instanceof ProviderError) throw err;
    throw new ProviderError(signal.aborted ? 408 : err instanceof SyntaxError ? 460 : 503);
  }
}

export async function verifyKey(config: EntrimConfig) {
  await chat(config, [{ role: 'user', content: 'Hello' }], 25000);
}

// Reapply the existing response contracts locally, including nested rows, checks and references.
function matches(value: unknown, schema: Schema): boolean {
  if (schema.type === 'integer') return Number.isSafeInteger(value);
  if (schema.type === 'string') return typeof value === 'string';
  if (schema.type === 'array') return Array.isArray(value) && value.length <= 600 &&
    value.every(item => matches(item, schema.items!));
  if (schema.type !== 'object' || !value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  const properties = schema.properties!;
  return (schema.required || []).every(k => Object.hasOwn(obj, k)) &&
    Object.keys(obj).every(k => Object.hasOwn(properties, k) && matches(obj[k], properties[k]));
}

export async function generate(config: EntrimConfig, options: {
  system: string; prompt: string; schema: Schema; images: Picture[]; maxTokens: number; timeout: number; concise: boolean;
}) {
  const { system, prompt, schema, images, maxTokens, timeout } = options;
  const content = images.length ? [
    { type: 'text', text: prompt },
    ...images.map(p => ({
      type: 'image_url', image_url: { url: 'data:' + p.mimeType + ';base64,' + p.data },
    })),
  ] : prompt;
  // The endpoint need only support chat completions, not provider-specific JSON schema flags.
  const answer = await chat(config, [
    { role: 'system', content: system +
        ' Reply only with one JSON object matching this JSON schema. Include every required field. ' +
        'Use plain text inside strings. No extra keys, markdown or commentary. ' + JSON.stringify(schema) },
    { role: 'user', content },
  ], timeout, maxTokens, options.concise);
  let value;
  try {
    value = JSON.parse(answer.replace(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i, '$1'));
  } catch {
    console.error('entrim-diag', JSON.stringify({ stage: 'json', len: answer.length, head: answer.slice(0, 120) }));
    throw new ProviderError(460, 'json len=' + answer.length + ' head=' + JSON.stringify(answer.slice(0, 160)));
  }
  if (!matches(value, schema) || JSON.stringify(value).includes(config.key)) {
    console.error('entrim-diag', JSON.stringify({ stage: 'schema', len: answer.length, keys: value && typeof value === 'object' ? Object.keys(value) : null }));
    throw new ProviderError(460, 'schema len=' + answer.length + ' keys=' + JSON.stringify(value && typeof value === 'object' ? Object.keys(value) : value));
  }
  return value;
}
