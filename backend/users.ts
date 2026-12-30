import { get, put } from '@vercel/blob';
import type { Env } from './config.ts';

// Accounts live in a private Vercel Blob store: one JSON document per email,
// named by a hash of the address so the store never lists mailboxes. An
// account created with Google has no password; an account created by email
// has only a PBKDF2 hash. An email account can link a Google sign-in later.
// Local development and tests use an in-process map instead (no Blob
// credentials configured), so accounts created there reset on restart.

export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 200;
export const MAX_NAME = 60;
export const PASSWORD_ITERATIONS = 600000;

export type PasswordHash = { salt: string; hash: string; iterations: number };
export type UserRecord = {
  id: string; email: string; name: string; createdAt: string;
  password?: PasswordHash; googleSub?: string;
};

export const GOOGLE_SUB = /^[A-Za-z0-9_-]{5,255}$/;

const enc = new TextEncoder();

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function b64(bytes: Uint8Array) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

type Bytes = Uint8Array<ArrayBuffer>;

function unb64(value: string): Bytes {
  try {
    const bin = atob(value);
    const out = new Uint8Array(new ArrayBuffer(bin.length));
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return new Uint8Array(new ArrayBuffer(0));
  }
}

function equalBytes(a: Uint8Array, b: Uint8Array) {
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return a.length > 0 && diff === 0;
}

export async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(value));
  return toHex(new Uint8Array(digest));
}

export function hashEmail(email: string) {
  return sha256Hex('hookyarn-email:' + email);
}

export function normalizeEmail(value: unknown) {
  if (typeof value !== 'string') return '';
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(email) ? email : '';
}

export function normalizeName(value: unknown) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME) : '';
}

export async function derivePassword(password: string, salt: Bytes, iterations: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string) {
  const salt: Bytes = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const hash = await derivePassword(password, salt, PASSWORD_ITERATIONS);
  return { salt: b64(salt), hash: b64(hash), iterations: PASSWORD_ITERATIONS };
}

export async function checkPassword(password: string, stored: PasswordHash | null | undefined) {
  const salt = unb64(stored?.salt || '');
  const expected = unb64(stored?.hash || '');
  const iterations = Number.isSafeInteger(stored?.iterations) && stored!.iterations >= 100000 && stored!.iterations <= 2000000
    ? stored!.iterations : PASSWORD_ITERATIONS;
  if (salt.length < 16 || expected.length !== 32) return false;
  return equalBytes(await derivePassword(password, salt, iterations), expected);
}

// Spent on unknown emails so a miss takes about as long as a wrong password.
export async function burnPassword(password: string) {
  await derivePassword(password, new Uint8Array(new ArrayBuffer(16)), PASSWORD_ITERATIONS);
}

export function newUserId() {
  return 'u_' + toHex(crypto.getRandomValues(new Uint8Array(12)));
}

export function isUserId(value: unknown): value is string {
  return typeof value === 'string' && /^u_[0-9a-f]{24}$/.test(value);
}

export async function newUser(email: string, password: string, name: string): Promise<UserRecord> {
  return {
    id: newUserId(), email, name, createdAt: new Date().toISOString(), password: await hashPassword(password),
  };
}

// A Google account has no password: the Google subject is the only credential.
export function newGoogleUser(email: string, googleSub: string, name: string): UserRecord {
  return { id: newUserId(), email, name, createdAt: new Date().toISOString(), googleSub };
}

// One JSON document per email. The local map keeps the serialized text so reads
// behave like the remote store (fresh objects, no shared mutation).
const memory = new Map<string, string>();

export function clearMemoryAccounts() {
  memory.clear();
}

function usesBlob(env: Env) {
  return !!(env.BLOB_READ_WRITE_TOKEN?.trim() || env.BLOB_STORE_ID?.trim());
}

function blobOptions(env: Env) {
  const token = env.BLOB_READ_WRITE_TOKEN?.trim();
  return { access: 'private' as const, ...(token ? { token } : {}) };
}

function pathOf(emailHash: string) {
  return 'accounts/' + emailHash + '.json';
}

function parseRecord(text: string): UserRecord | null {
  let value: unknown;
  try { value = JSON.parse(text); } catch { return null; }
  const user = value as Partial<UserRecord> | null;
  if (!user || typeof user !== 'object' || !isUserId(user.id) ||
      typeof user.email !== 'string' || !user.email || typeof user.name !== 'string' ||
      typeof user.createdAt !== 'string')
    return null;
  const pw = user.password;
  const hasPassword = !!pw && typeof pw === 'object' &&
    typeof pw.salt === 'string' && typeof pw.hash === 'string' && typeof pw.iterations === 'number';
  const hasGoogle = typeof user.googleSub === 'string' && GOOGLE_SUB.test(user.googleSub);
  if (!hasPassword && !hasGoogle) return null;
  return user as UserRecord;
}

export async function findUserByHash(env: Env, emailHash: string): Promise<UserRecord | null> {
  if (!/^[0-9a-f]{64}$/.test(emailHash)) return null;
  if (!usesBlob(env)) {
    const text = memory.get(emailHash);
    return text ? parseRecord(text) : null;
  }
  // useCache: false so a just-created account is visible immediately.
  const result = await get(pathOf(emailHash), { ...blobOptions(env), useCache: false });
  if (!result?.stream) return null;
  return parseRecord(await new Response(result.stream).text());
}

// Overwrites an existing document, for example to attach a Google subject to
// an email account. Path stays the email hash, so the account is unchanged.
export async function saveUser(env: Env, record: UserRecord): Promise<void> {
  const key = await hashEmail(record.email);
  const text = JSON.stringify(record);
  if (!usesBlob(env)) {
    memory.set(key, text);
    return;
  }
  await put(pathOf(key), text, {
    ...blobOptions(env), addRandomSuffix: false, allowOverwrite: true,
    contentType: 'application/json', cacheControlMaxAge: 60,
  });
}

export async function findUser(env: Env, email: string) {
  return findUserByHash(env, await hashEmail(email));
}

export async function createUser(env: Env, record: UserRecord): Promise<'created' | 'exists'> {
  const key = await hashEmail(record.email);
  const text = JSON.stringify(record);
  if (!usesBlob(env)) {
    if (memory.has(key)) return 'exists';
    memory.set(key, text);
    return 'created';
  }
  try {
    await put(pathOf(key), text, {
      ...blobOptions(env), addRandomSuffix: false, allowOverwrite: false,
      contentType: 'application/json', cacheControlMaxAge: 60,
    });
    return 'created';
  } catch (err) {
    // A concurrent sign-up with the same email wins the pathname. Only report
    // "exists" when the stored document is really there, otherwise keep the error.
    try { if (await findUserByHash(env, key)) return 'exists'; } catch {}
    throw err;
  }
}
