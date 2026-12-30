// Google sign-in uses the OAuth 2.0 authorization-code flow with a signed,
// short-lived state cookie. Only the Google subject and verified email are
// kept; tokens never reach the browser or the account store.

import type { Env } from './config.ts';
import {
  SESSION_COOKIE, SESSION_TTL_MS, issueToken, verifyToken, signingKey, sessionSecret,
  secureCookie, clearCookie, readCookie,
} from './session.ts';
import {
  GOOGLE_SUB, hashEmail, normalizeEmail, normalizeName, findUserByHash, createUser,
  newGoogleUser, saveUser, type UserRecord,
} from './users.ts';

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
export const OAUTH_COOKIE = 'hookyarn_oauth';
const STATE_TTL_MS = 10 * 60 * 1000;
const NEXT_VIEWS = ['generate', 'import', 'rescue', 'entrim', 'account'];

export type GoogleConfig = Readonly<{ clientId: string; clientSecret: string }>;

export function googleConfig(env: Env): GoogleConfig | null {
  const clientId = env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim() || '';
  if (!/^[\x21-\x7e]{8,200}$/.test(clientId) || !/^[\x21-\x7e]{8,200}$/.test(clientSecret))
    return null;
  return { clientId, clientSecret };
}

function callbackUrl(url: URL) {
  return url.origin + '/api/auth/google/callback';
}

function back(url: URL, reason: string) {
  return new Response(null, { status: 302, headers: { Location: new URL('/?auth=' + reason, url.origin).href } });
}

function redirect(url: URL, location: string, cookies: string[]) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}

function b64url(bytes: Uint8Array) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// GET /api/auth/google[?next=import] redirects to Google. Only a same-site
// navigation may start the flow; the signed state cookie ties the callback
// to this browser.
export async function googleStart(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const site = req.headers.get('sec-fetch-site');
  if (site && !['same-origin', 'none'].includes(site)) return back(url, 'denied');
  const google = googleConfig(env);
  const secret = sessionSecret(env);
  if (!google || !secret) return back(url, 'unconfigured');
  const view = url.searchParams.get('next') || '';
  const next = NEXT_VIEWS.includes(view) ? view : '';
  const state = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const token = await issueToken(await signingKey(secret), { state, next, iat: new Date().toISOString() }, STATE_TTL_MS);
  const authorize = new URL(AUTHORIZE_URL);
  authorize.searchParams.set('client_id', google.clientId);
  authorize.searchParams.set('redirect_uri', callbackUrl(url));
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('scope', 'openid email profile');
  authorize.searchParams.set('state', state);
  authorize.searchParams.set('prompt', 'select_account');
  return redirect(url, authorize.href, [secureCookie(OAUTH_COOKIE, token, STATE_TTL_MS / 1000, url)]);
}

async function exchange(config: GoogleConfig, code: string, url: URL) {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, client_id: config.clientId, client_secret: config.clientSecret,
      redirect_uri: callbackUrl(url), grant_type: 'authorization_code',
    }),
  });
  if (!response.ok) return null;
  const data = await response.json() as { access_token?: unknown };
  return typeof data?.access_token === 'string' && data.access_token ? data.access_token : null;
}

async function profile(accessToken: string) {
  const response = await fetch(USERINFO_URL, {
    redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json' },
  });
  if (!response.ok) return null;
  const data = await response.json() as { sub?: unknown; email?: unknown; email_verified?: unknown; name?: unknown };
  const sub = typeof data?.sub === 'string' ? data.sub : '';
  const email = normalizeEmail(data?.email);
  if (!GOOGLE_SUB.test(sub) || !email || data.email_verified !== true) return null;
  return { sub, email, name: normalizeName(data?.name) };
}

// Finds the account for a verified Google identity. A new email creates a
// passwordless account. An existing email account is linked once (its email
// was verified by Google); a different Google subject for the same email is
// reported instead of silently replacing the link.
async function accountFor(env: Env, who: { sub: string; email: string; name: string }): Promise<{ user: UserRecord } | { conflict: true }> {
  const emailHash = await hashEmail(who.email);
  let user = await findUserByHash(env, emailHash);
  if (!user) {
    const created = newGoogleUser(who.email, who.sub, who.name);
    if ((await createUser(env, created)) === 'created') return { user: created };
    user = await findUserByHash(env, emailHash);
    if (!user) throw Error('Account not stored');
  }
  if (user.googleSub === who.sub) return { user };
  if (user.googleSub) return { conflict: true };
  const linked = { ...user, googleSub: who.sub };
  await saveUser(env, linked);
  return { user: linked };
}

// GET /api/auth/google/callback verifies the state, exchanges the code for
// the verified email and issues the same signed session cookie as email login.
export async function googleCallback(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const clear = clearCookie(OAUTH_COOKIE, url);
  const google = googleConfig(env);
  const secret = sessionSecret(env);
  if (!google || !secret) return redirect(url, new URL('/?auth=unconfigured', url.origin).href, [clear]);
  const failed = (reason: string) => redirect(url, new URL('/?auth=' + reason, url.origin).href, [clear]);
  if (url.searchParams.get('error')) return failed(url.searchParams.get('error') === 'access_denied' ? 'denied' : 'failed');
  const state = url.searchParams.get('state') || '';
  const code = url.searchParams.get('code') || '';
  if (!state || !code || code.length > 2048) return failed('failed');

  const key = await signingKey(secret);
  const payload = await verifyToken(key, readCookie(req.headers, OAUTH_COOKIE));
  if (!payload || typeof payload.state !== 'string' || !sameText(payload.state, state))
    return failed('failed');

  let who;
  try {
    const accessToken = await exchange(google, code, url);
    who = accessToken ? await profile(accessToken) : null;
  } catch {
    who = null;
  }
  if (!who) return failed('failed');

  let result;
  try {
    result = await accountFor(env, who);
  } catch {
    return failed('failed');
  }
  if ('conflict' in result) return failed('conflict');

  const user = result.user;
  const emailHash = await hashEmail(user.email);
  const session = await issueToken(key, {
    uid: user.id, iat: new Date().toISOString(), eh: emailHash,
  }, SESSION_TTL_MS);
  const next = typeof payload.next === 'string' && NEXT_VIEWS.includes(payload.next)
    ? (payload.next === 'account' ? '/' : '/?setup=' + payload.next)
    : '/';
  return redirect(url, new URL(next, url.origin).href, [
    clear, secureCookie(SESSION_COOKIE, session, SESSION_TTL_MS / 1000, url),
  ]);
}
