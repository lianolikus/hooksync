import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../backend/index.ts';
import { workspaceKey, entryPath, loadAccount, signIn as clientSignIn, signOut as clientSignOut } from '../src/session.js';
import { withSession, ORIGIN, APP_PASSWORD } from './helpers.mjs';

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

test('Password sign-in issues a signed session cookie with a stable opaque scope', async () => {
  const first = await post('/api/auth', { password: APP_PASSWORD });
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { signedIn: true });
  const cookie = first.headers.get('set-cookie');
  assert.match(cookie, /^hookyarn_session=[^;]+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=2592000/);
  assert.match(cookie, /; Secure/);
  const pair = cookie.split(';')[0];

  const account = await (await post('/api/account', {}, { cookie: pair })).json();
  assert.equal(account.signedIn, true);
  assert.match(account.scope, /^[0-9a-f]{64}$/);
  assert.equal(account.name, '');
  assert.equal(account.email, '');

  const again = await (await post('/api/account', {}, { cookie: pair })).json();
  assert.deepEqual(again, account);
  // A fresh sign-in keeps the same scope, so saved projects survive re-login.
  const second = await post('/api/auth', { password: APP_PASSWORD });
  const secondAccount = await (await post('/api/account', {}, { cookie: second.headers.get('set-cookie').split(';')[0] })).json();
  assert.deepEqual(secondAccount, account);
  assert.notEqual(workspaceKey(account), workspaceKey({ signedIn: false }));
});

test('Wrong, empty and forged credentials are rejected', async () => {
  assert.equal((await post('/api/auth', { password: 'nope' })).status, 401);
  assert.equal((await post('/api/auth', { password: '' })).status, 401);
  assert.equal((await post('/api/auth', {})).status, 401);
  // A tampered cookie is not a session.
  const forged = 'hookyarn_session=eyJ1aWQiOiJvd25lciIsImlhdCI6IngiLCJleHAiOjk5OTk5OTk5OTk5OTl9.bad';
  const forgedRes = await post('/api/account', {}, { cookie: forged });
  assert.equal(forgedRes.status, 200);
  assert.deepEqual(await forgedRes.json(), { signedIn: false });
});

test('Sign-in requires same-origin JSON and a configured server', async () => {
  assert.equal((await post('/api/auth', { password: APP_PASSWORD }, { Origin: 'https://other.test' })).status, 403);
  assert.equal((await handleApi(new Request(ORIGIN + '/api/auth', {
    method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'x',
  }), env)).status, 415);
  const bare = await handleApi(new Request(ORIGIN + '/api/auth', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'x' }),
  }), {});
  assert.equal(bare.status, 503);
});

test('Sign-out clears the cookie and sign-in status reflects the session', async () => {
  const signedIn = await post('/api/auth', { password: APP_PASSWORD });
  const cookie = signedIn.headers.get('set-cookie').split(';')[0];
  const status = await (await handleApi(new Request(ORIGIN + '/api/auth', { headers: { cookie } }), env)).json();
  assert.deepEqual(status, { configured: true, signedIn: true });
  const anon = await (await handleApi(new Request(ORIGIN + '/api/auth'), env)).json();
  assert.deepEqual(anon, { configured: true, signedIn: false });
  const out = await post('/api/auth/signout', {}, { cookie });
  assert.equal(out.status, 200);
  assert.match(out.headers.get('set-cookie'), /^hookyarn_session=; .*Max-Age=0/);
});

test('Repeated wrong passwords are throttled', async () => {
  const headers = { 'x-forwarded-for': '203.0.113.9' };
  let last;
  for (let i = 0; i < 10; i++) last = await post('/api/auth', { password: 'wrong-' + i }, headers);
  assert.equal(last.status, 429);
});

test('Client session helpers and return links are restricted to valid values', async () => {
  for (const view of ['import', 'generate', 'rescue', 'entrim'])
    assert.equal(entryPath(view), '/?setup=' + view);
  assert.equal(entryPath('//unknown.test'), '/');
  let m = (globalThis.fetch = async () => Response.json({ signedIn: true, scope: 'undefined' }));
  await assert.rejects(loadAccount(), /Invalid/);
  globalThis.fetch = async () => Response.json({ signedIn: false });
  assert.equal((await loadAccount()).signedIn, false);
  globalThis.fetch = async (url, options) => {
    if (String(url) === '/api/auth') {
      assert.deepEqual(JSON.parse(options.body), { password: 'pw' });
      return Response.json({ signedIn: true });
    }
    return Response.json({ signedIn: false });
  };
  assert.deepEqual(await clientSignIn('pw'), { signedIn: true });
  assert.deepEqual(await clientSignOut(), { signedIn: false });
});
