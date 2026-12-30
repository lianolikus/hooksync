// Runtime bindings stay on the server. Only publicStatus may be serialized.
export type Env = {
  HOOKYARN_VAULT_KEY?: string;
  HOOKYARN_BASE_URL?: string;
  HOOKYARN_MODEL_ID?: string;
  SUBTEXT_API_KEY?: string;
  // Signs the session cookie. Generate once with `openssl rand -hex 32`.
  HOOKYARN_SESSION_SECRET?: string;
  // Google OAuth client (type Web). Both must be set for Google sign-in.
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  // Private Vercel Blob store that holds email accounts. Both are provided by
  // Vercel when the store is connected; without them accounts live in memory.
  BLOB_STORE_ID?: string;
  BLOB_READ_WRITE_TOKEN?: string;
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
