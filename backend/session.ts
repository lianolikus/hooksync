// Server-verified sessions replace the identity headers a hosting gateway used
// to inject. A browser cannot forge a user id by sending a header: the only
// way to become signed in is to present a valid session cookie signed with the
// server secret, issued by /api/auth after a password check.

import { isUserId } from './users.ts';

export const SESSION_COOKIE = 'hookyarn_session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FAILURES = 8;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

const enc = new TextEncoder();

function b64url(bytes: Uint8Array) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64url(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type SessionSecret = { HOOKYARN_SESSION_SECRET?: string; HOOKYARN_APP_PASSWORD?: string };

export function sessionSecret(env: SessionSecret) {
  const secret = env.HOOKYARN_SESSION_SECRET?.trim() || '';
  return secret.length >= 32 ? secret : '';
}

export async function signingKey(secret: string) {
  return crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']
  );
}

async function sign(key: CryptoKey, data: string) {
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return b64url(new Uint8Array(sig));
}

export async function issueToken(key: CryptoKey, payload: object, ttlMs: number) {
  const body = b64url(enc.encode(JSON.stringify({ ...payload, exp: Date.now() + ttlMs })));
  return body + '.' + (await sign(key, body));
}

export async function verifyToken(key: CryptoKey, token: string | undefined) {
  if (!token) return null;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const given = token.slice(dot + 1);
  if (!constantTimeEqual(given, await sign(key, body))) return null;
  let payload: Record<string, unknown>;
  try { payload = JSON.parse(new TextDecoder().decode(unb64url(body))); } catch { return null; }
  if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
  return payload;
}

export function readCookie(headers: Headers, name: string) {
  const raw = headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return undefined;
}

// Returns the signed-in owner id and, for email accounts, the hash of the
// email so the profile can be loaded without scanning the store. "owner" is
// the shared legacy password login; an email account is "u_" plus 24 hex
// characters. The cookie is the only proof: an id alone grants nothing.
export type SessionDetails = { uid: string; emailHash: string | null };

export async function sessionDetails(env: SessionSecret, headers: Headers): Promise<SessionDetails | null> {
  const secret = sessionSecret(env);
  if (!secret) return null;
  const key = await signingKey(secret);
  const payload = await verifyToken(key, readCookie(headers, SESSION_COOKIE));
  if (!payload || typeof payload.iat !== 'string') return null;
  const uid = payload.uid;
  if (uid === 'owner') return { uid, emailHash: null };
  if (!isUserId(uid)) return null;
  const emailHash = typeof payload.eh === 'string' && /^[0-9a-f]{64}$/.test(payload.eh) ? payload.eh : null;
  return { uid, emailHash };
}

export function tokenExpiry(token: string | undefined) {
  if (!token) return 0;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return 0;
  try {
    const payload = JSON.parse(new TextDecoder().decode(unb64url(token.slice(0, dot))));
    return typeof payload.exp === 'number' ? payload.exp : 0;
  } catch {
    return 0;
  }
}

// Compare the submitted password to the configured one without leaking length.
export async function passwordMatches(env: SessionSecret, submitted: string) {
  const expected = env.HOOKYARN_APP_PASSWORD?.trim() || '';
  if (!expected || !submitted) return false;
  const key = await signingKey('hookyarn-password-compare');
  const [a, b] = await Promise.all([sign(key, submitted), sign(key, expected)]);
  return constantTimeEqual(a, b);
}

export function secureCookie(name: string, value: string, maxAgeSeconds: number, url: URL) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return name + '=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + maxAgeSeconds + secure;
}

export function clearCookie(name: string, url: URL) {
  return secureCookie(name, '', 0, url);
}

// Small failure throttle per browser, keyed by a hash of the cookie header so
// no address is stored. In-memory only; at worst it resets on a new instance.
const failures = new Map<string, { count: number; since: number }>();

function failureKey(headers: Headers) {
  const raw = headers.get('cookie') || headers.get('x-forwarded-for') || 'local';
  let hash = 0;
  for (let i = 0; i < raw.length; i++) hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  return String(hash);
}

export function tooManyFailures(headers: Headers) {
  const entry = failures.get(failureKey(headers));
  if (!entry) return false;
  if (Date.now() - entry.since > FAILURE_WINDOW_MS) {
    failures.delete(failureKey(headers));
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function recordFailure(headers: Headers) {
  const name = failureKey(headers);
  const entry = failures.get(name);
  if (!entry || Date.now() - entry.since > FAILURE_WINDOW_MS)
    failures.set(name, { count: 1, since: Date.now() });
  else entry.count++;
}

export function resetFailures(headers: Headers) {
  failures.delete(failureKey(headers));
}
