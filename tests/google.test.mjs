import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../backend/index.ts';
import { clearMemoryAccounts, hashEmail, findUserByHash } from '../backend/users.ts';
import { withSession, ORIGIN, GOOGLE_CLIENT_ID } from './helpers.mjs';

const baseEnv = withSession({
  HOOKYARN_VAULT_KEY: 'test-vault-key-1234',
  HOOKYARN_BASE_URL: 'https://api.entrim.ai/v1',
  HOOKYARN_MODEL_ID: 'deepseek-ai/DeepSeek-V4.1-Flash-1214',
});

function get(path, cookie = '', env = baseEnv, headers = {}) {
  return handleApi(new Request(ORIGIN + path, {
    headers: { ...(cookie && { cookie }), ...headers },
  }), env);
}

function post(path, body, cookie = '', env = baseEnv) {
  return handleApi(new Request(ORIGIN + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, ...(cookie && { cookie }) },
    body: JSON.stringify(body),
  }), env);
}

async function accountOf(cookie, env = baseEnv) {
  return (await post('/api/account', {}, cookie, env)).json();
}

// Starts the flow and returns the state from the redirect URL plus the state cookie.
async function start(env = baseEnv, next = '') {
  const res = await get('/api/auth/google' + (next ? '?next=' + next : ''), '', env);
  assert.equal(res.status, 302);
  const location = new URL(res.headers.get('location'));
  const setCookie = res.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0];
  return { res, location, cookie, state: location.searchParams.get('state') || '' };
}

// Mocks Google's token and userinfo endpoints.
function mockGoogle(t, who, { tokenOk = true } = {}) {
  return t.mock.method(globalThis, 'fetch', async (url) => {
    const u = String(url);
    if (u === 'https://oauth2.googleapis.com/token') {
      return tokenOk ? Response.json({ access_token: 'mock-access-token', token_type: 'Bearer' })
        : new Response('{"error":"invalid_grant"}', { status: 400 });
    }
    if (u === 'https://openidconnect.googleapis.com/v1/userinfo') {
      return Response.json(who);
    }
    throw Error('unexpected fetch ' + u);
  });
}

test('Google start redirects to Google with state, redirect URI and the configured client id', async () => {
  const { location, res, state, cookie } = await start(baseEnv, 'import');
  assert.equal(location.origin, 'https://accounts.google.com');
  assert.equal(location.pathname, '/o/oauth2/v2/auth');
  assert.equal(location.searchParams.get('client_id'), GOOGLE_CLIENT_ID);
  assert.equal(location.searchParams.get('redirect_uri'), ORIGIN + '/api/auth/google/callback');
  assert.equal(location.searchParams.get('response_type'), 'code');
  assert.match(location.searchParams.get('scope'), /openid/);
  assert.match(state, /^[A-Za-z0-9_-]{40,}$/);
  assert.match(cookie, /^hookyarn_oauth=/);
  assert.match(res.headers.get('set-cookie'), /HttpOnly/);
  assert.match(res.headers.get('set-cookie'), /Max-Age=600/);
});

test('Google start without OAuth credentials redirects back with a clear reason', async () => {
  const env = { ...baseEnv, GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '' };
  const missing = await get('/api/auth/google', '', env);
  assert.equal(missing.status, 302);
  assert.equal(new URL(missing.headers.get('location')).searchParams.get('auth'), 'unconfigured');
  const half = await get('/api/auth/google', '', { ...baseEnv, GOOGLE_CLIENT_SECRET: '' });
  assert.equal(new URL(half.headers.get('location')).searchParams.get('auth'), 'unconfigured');
});

test('Google callback creates a passwordless account, sets a session and keeps its scope', async t => {
  clearMemoryAccounts();
  const who = { sub: 'google-subject-1234567890', email: 'G.User@Example.com', email_verified: true, name: 'Gil User' };
  const mock = mockGoogle(t, who);
  const { state, cookie } = await start();

  const cb = await get('/api/auth/google/callback?code=auth-code-1&state=' + state, cookie);
  assert.equal(cb.status, 302);
  assert.equal(cb.headers.get('location'), ORIGIN + '/');
  const cookies = cb.headers.getSetCookie ? cb.headers.getSetCookie() : [cb.headers.get('set-cookie')];
  const session = cookies.find(c => c.startsWith('hookyarn_session='));
  assert.ok(session, 'session cookie set');
  const cleared = cookies.find(c => c.startsWith('hookyarn_oauth='));
  assert.match(cleared, /Max-Age=0/);

  const sessionCookie = session.split(';')[0];
  const account = await accountOf(sessionCookie);
  assert.equal(account.signedIn, true);
  assert.equal(account.email, 'g.user@example.com');
  assert.equal(account.name, 'Gil User');
  assert.match(account.scope, /^[0-9a-f]{64}$/);

  // Stored record has the Google subject and no password hash.
  const stored = await findUserByHash(baseEnv, await hashEmail('g.user@example.com'));
  assert.equal(stored.googleSub, who.sub);
  assert.equal(stored.password, undefined);

  // Second Google sign-in reuses the same account and scope.
  const second = await start();
  const cb2 = await get('/api/auth/google/callback?code=auth-code-2&state=' + second.state, second.cookie);
  const session2 = (cb2.headers.getSetCookie ? cb2.headers.getSetCookie() : [cb2.headers.get('set-cookie')])
    .find(c => c.startsWith('hookyarn_session=')).split(';')[0];
  assert.deepEqual(await accountOf(session2), account);

  // Email+password login for a Google-only account fails generically.
  const login = await post('/api/auth/login', { email: 'g.user@example.com', password: 'anything-1' });
  assert.equal(login.status, 401);

  // Exactly two calls to Google (token + userinfo) per callback.
  assert.equal(mock.mock.callCount(), 4);
  const tokenCall = mock.mock.calls[0];
  assert.equal(tokenCall.arguments[0], 'https://oauth2.googleapis.com/token');
  assert.ok(String(tokenCall.arguments[1].body).includes('client_id=' + encodeURIComponent(GOOGLE_CLIENT_ID)));
});

test('Google callback honors the next view and rejects a mismatched state', async t => {
  clearMemoryAccounts();
  mockGoogle(t, { sub: 'google-subject-next-123', email: 'next@example.com', email_verified: true });
  const { state, cookie } = await start(baseEnv, 'import');
  const ok = await get('/api/auth/google/callback?code=c&state=' + state, cookie);
  assert.equal(ok.headers.get('location'), ORIGIN + '/?setup=import');

  const bad = await get('/api/auth/google/callback?code=c&state=wrong-state', cookie);
  assert.equal(bad.status, 302);
  assert.equal(new URL(bad.headers.get('location')).searchParams.get('auth'), 'failed');
  const missing = await get('/api/auth/google/callback?code=c&state=' + state);
  assert.equal(new URL(missing.headers.get('location')).searchParams.get('auth'), 'failed');
});

test('Google callback reports cancellation and provider errors without creating an account', async t => {
  clearMemoryAccounts();
  const mock = mockGoogle(t, { sub: 'x', email: 'x@example.com', email_verified: true });
  const denied = await get('/api/auth/google/callback?error=access_denied');
  assert.equal(new URL(denied.headers.get('location')).searchParams.get('auth'), 'denied');
  const failed = await get('/api/auth/google/callback?error=server_error');
  assert.equal(new URL(failed.headers.get('location')).searchParams.get('auth'), 'failed');
  assert.equal(mock.mock.callCount(), 0);
});

test('An email account is linked to Google once and keeps its password login', async t => {
  clearMemoryAccounts();
  const email = 'link@example.com';
  const signup = await post('/api/auth/signup', { email, password: 'right-password' });
  assert.equal(signup.status, 200);
  const before = await accountOf(signup.headers.get('set-cookie').split(';')[0]);

  mockGoogle(t, { sub: 'google-subject-link-1', email, email_verified: true, name: 'Linked' });
  const { state, cookie } = await start();
  const cb = await get('/api/auth/google/callback?code=c&state=' + state, cookie);
  const session = (cb.headers.getSetCookie ? cb.headers.getSetCookie() : [cb.headers.get('set-cookie')])
    .find(c => c.startsWith('hookyarn_session=')).split(';')[0];
  const after = await accountOf(session);
  assert.equal(after.signedIn, true);
  assert.equal(after.scope, before.scope);
  assert.equal(after.email, email);

  // The existing password still works.
  assert.equal((await post('/api/auth/login', { email, password: 'right-password' })).status, 200);

  // A different Google subject for the same email is reported as a conflict.
  mockGoogle(t, { sub: 'google-subject-other-2', email, email_verified: true });
  const again = await start();
  const conflict = await get('/api/auth/google/callback?code=c&state=' + again.state, again.cookie);
  assert.equal(new URL(conflict.headers.get('location')).searchParams.get('auth'), 'conflict');
});

test('A Google email must be verified', async t => {
  clearMemoryAccounts();
  mockGoogle(t, { sub: 'google-subject-unverified', email: 'unverified@example.com', email_verified: false });
  const { state, cookie } = await start();
  const cb = await get('/api/auth/google/callback?code=c&state=' + state, cookie);
  assert.equal(new URL(cb.headers.get('location')).searchParams.get('auth'), 'failed');
});

test('A failed token exchange does not create an account', async t => {
  clearMemoryAccounts();
  mockGoogle(t, { sub: 'google-subject-token', email: 'token@example.com', email_verified: true }, { tokenOk: false });
  const { state, cookie } = await start();
  const cb = await get('/api/auth/google/callback?code=c&state=' + state, cookie);
  assert.equal(new URL(cb.headers.get('location')).searchParams.get('auth'), 'failed');
  assert.equal(await findUserByHash(baseEnv, await hashEmail('token@example.com')), null);
});

test('Cross-site navigation cannot start the Google flow', async () => {
  const res = await get('/api/auth/google', '', baseEnv, { 'sec-fetch-site': 'cross-site' });
  assert.equal(res.status, 302);
  assert.equal(new URL(res.headers.get('location')).searchParams.get('auth'), 'denied');
  assert.equal(res.headers.get('set-cookie'), null);
});
