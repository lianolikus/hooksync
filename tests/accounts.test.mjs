import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../backend/index.ts';
import { clearMemoryAccounts } from '../backend/users.ts';
import { workspaceKey, entryPath, loadAccount, signOut as clientSignOut } from '../src/session.js';
import { withSession, ORIGIN, signUp, call } from './helpers.mjs';

const env = withSession({
  HOOKYARN_VAULT_KEY: 'test-vault-key-1234',
  HOOKYARN_BASE_URL: 'https://api.entrim.ai/v1',
  HOOKYARN_MODEL_ID: 'deepseek-ai/DeepSeek-V4.1-Flash-1214',
});

function post(path, body, headers = {}) {
  return handleApi(new Request(ORIGIN + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  }), env);
}

test('Guest mode does not create an account or expose a previous visitor', async () => {
  const res = await post('/api/account', {});
  assert.match(res.headers.get('cache-control'), /no-store/);
  assert.deepEqual(await res.json(), { signedIn: false });
  assert.equal(workspaceKey({ signedIn: false }), 'hookyarn-v1');
});

test('Email sign-up issues a signed session cookie with a stable opaque scope', async () => {
  clearMemoryAccounts();
  const first = await signUp(env, 'stable@example.com', 'a-good-password', 'Ann');
  assert.equal(first.res.status, 200);
  assert.deepEqual(await first.res.json(), { signedIn: true });
  const cookie = first.res.headers.get('set-cookie');
  assert.match(cookie, /^hookyarn_session=[^;]+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=2592000/);
  assert.match(cookie, /; Secure/);

  const account = await (await post('/api/account', {}, { cookie: first.cookie })).json();
  assert.equal(account.signedIn, true);
  assert.match(account.scope, /^[0-9a-f]{64}$/);
  assert.equal(account.name, 'Ann');
  assert.equal(account.email, 'stable@example.com');
  // A fresh login keeps the same scope, so saved projects survive re-login.
  const login = await post('/api/auth/login', { email: 'stable@example.com', password: 'a-good-password' });
  const again = await (await post('/api/account', {}, { cookie: login.headers.get('set-cookie').split(';')[0] })).json();
  assert.deepEqual(again, account);
  assert.notEqual(workspaceKey(account), workspaceKey({ signedIn: false }));
});

test('Wrong, empty and forged credentials are rejected', async () => {
  assert.equal((await post('/api/auth/login', { email: 'nobody@example.com', password: 'nope' })).status, 401);
  assert.equal((await post('/api/auth/login', { email: '', password: '' })).status, 401);
  assert.equal((await post('/api/auth/login', {})).status, 401);
  // There is no shared app-password endpoint any more.
  assert.equal((await post('/api/auth', { password: 'anything' })).status, 405);
  // A tampered cookie is not a session.
  const forged = 'hookyarn_session=eyJ1aWQiOiJ1XzAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMCIsImlhdCI6IngiLCJleHAiOjk5OTk5OTk5OTk5OTl9.bad';
  const forgedRes = await post('/api/account', {}, { cookie: forged });
  assert.equal(forgedRes.status, 200);
  assert.deepEqual(await forgedRes.json(), { signedIn: false });
});

test('Sign-in requires same-origin JSON and a configured server', async () => {
  assert.equal((await post('/api/auth/login', { email: 'a@example.com', password: 'x' }, { Origin: 'https://other.test' })).status, 403);
  assert.equal((await handleApi(new Request(ORIGIN + '/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'x',
  }), env)).status, 415);
  const bare = await handleApi(new Request(ORIGIN + '/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'a@example.com', password: 'x' }),
  }), {});
  assert.equal(bare.status, 503);
});

test('Sign-out clears the cookie and auth status reports email and Google availability', async () => {
  clearMemoryAccounts();
  const signedIn = await signUp(env, 'status@example.com', 'a-good-password');
  const status = await (await handleApi(new Request(ORIGIN + '/api/auth', { headers: { cookie: signedIn.cookie } }), env)).json();
  assert.deepEqual(status, { configured: true, google: true, signedIn: true });
  const anon = await (await handleApi(new Request(ORIGIN + '/api/auth'), env)).json();
  assert.deepEqual(anon, { configured: true, google: true, signedIn: false });
  const noGoogle = await (await handleApi(new Request(ORIGIN + '/api/auth'), { HOOKYARN_SESSION_SECRET: env.HOOKYARN_SESSION_SECRET })).json();
  assert.deepEqual(noGoogle, { configured: true, google: false, signedIn: false });
  const out = await post('/api/auth/signout', {}, { cookie: signedIn.cookie });
  assert.equal(out.status, 200);
  assert.match(out.headers.get('set-cookie'), /^hookyarn_session=; .*Max-Age=0/);
});

test('Client session helpers and return links are restricted to valid values', async () => {
  for (const view of ['import', 'generate', 'rescue', 'entrim'])
    assert.equal(entryPath(view), '/?setup=' + view);
  assert.equal(entryPath('//unknown.test'), '/');
  globalThis.fetch = async () => Response.json({ signedIn: true, scope: 'undefined' });
  await assert.rejects(loadAccount(), /Invalid/);
  globalThis.fetch = async () => Response.json({ signedIn: false });
  assert.equal((await loadAccount()).signedIn, false);
  globalThis.fetch = async () => Response.json({ signedIn: false });
  assert.deepEqual(await clientSignOut(), { signedIn: false });
});

test('The API surface no longer exposes invite or app-password routes', async () => {
  const legacy = await call(env, 'auth', { password: 'x' }, { method: 'POST' });
  assert.equal(legacy.status, 405);
});
