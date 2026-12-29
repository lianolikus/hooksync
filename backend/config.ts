// Runtime bindings stay on the server. Only publicStatus may be serialized.
export type Env = {
  HOOKYARN_VAULT_KEY?: string;
  HOOKYARN_BASE_URL?: string;
  HOOKYARN_MODEL_ID?: string;
  SUBTEXT_API_KEY?: string;
  // Signs the session cookie. Generate once with `openssl rand -hex 32`.
  HOOKYARN_SESSION_SECRET?: string;
  // Shared password that unlocks AI tools and the signed-in workspace.
  HOOKYARN_APP_PASSWORD?: string;
  // Local development only. Never set this in production: it trusts a header
  // the Vite dev middleware sets after checking its local demo cookie.
  HOOKYARN_DEV_USER?: string;
};

export type EntrimConfig = Readonly<{
  key: string;
  baseUrl: string;
  model: string;
}>;

export function getEntrimConfig(env: Env): EntrimConfig | null {
  const key = env.HOOKYARN_VAULT_KEY?.trim() || '';
  const baseUrl = env.HOOKYARN_BASE_URL?.trim().replace(/\/+$/, '') || '';
  const model = env.HOOKYARN_MODEL_ID?.trim() || '';
  if (!/^[\x21-\x7e]{8,1024}$/.test(key) || !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,254}$/.test(model))
    return null;
  // Do not send an old 32-byte base64 encryption key as an API token.
  if (/^[A-Za-z0-9+/]{43}=$/.test(key) || model.includes(key)) return null;
  try {
    const url = new URL(baseUrl);
    if (url.origin !== 'https://api.entrim.ai' || url.username || url.password ||
        url.search || url.hash || !/^\/v\d+$/.test(url.pathname)) return null;
    return { key, baseUrl: url.origin + url.pathname, model };
  } catch {
    return null;
  }
}

export function publicStatus(config: EntrimConfig | null, signedIn: boolean) {
  return { configured: !!config, model: config?.model || '', signedIn };
}
