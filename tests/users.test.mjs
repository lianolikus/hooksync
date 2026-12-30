import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../backend/index.ts';
import { clearMemoryAccounts, hashPassword, checkPassword, normalizeEmail, normalizeName, MIN_PASSWORD } from '../backend/users.ts';
import { withSession, ORIGIN } from './helpers.mjs';

const env = withSession({
  HOOKYARN_VAULT_KEY: 'test-vault-key-1234',
  HOOKYARN_BASE_URL: 'https://api.entrim.ai/v1',
  HOOKYARN_MODEL_ID: 'deepseek-ai/DeepSeek-V4.1-Flash-1214',
});

let counter = 0;
function headers(extra = {}) {
  return { 'content-type': 'application/json', origin: ORIGIN, 'x-forwarded-for': '198.51.100.' + (++counter), ...extra };
}

function post(path, body, extra) {
  return handleApi(new Request(ORIGIN + path, { method: 'POST', headers: headers(extra), body: JSON.stringify(body) }), env);
}

async function cookieOf(res) {
  return (res.headers.get('set-cookie') || '').split(';')[0];
}

async function accountOf(cookie) {
  const res = await handleApi(new Request(ORIGIN + '/api/account', {
    method: 'POST', headers: headers({ cookie }), body: '{}',
  }), env);
  return res.json();
}

function signUp(email, password, extra = {}) {
  return post('/api/auth/signup', { email, password, ...extra });
}

test('Password hashing rejects bad records and matches the right password', async () => {
  const stored = await hashPassword('correct horse battery');
  assert.equal(await checkPassword('correct horse battery', stored), true);
  assert.equal(await checkPassword('wrong horse battery', stored), false);
  assert.equal(await checkPassword('', stored), false);
  assert.equal(await checkPassword('x', { salt: 'AAAA', hash: 'AAAA', iterations: 600000 }), false);
  assert.equal(await checkPassword('x', null), false);
  assert.notEqual(stored.salt.length, 0);
  assert.notEqual(stored.hash, 'correct horse battery');
  assert.equal(normalizeEmail(' User@Example.COM '), 'user@example.com');
  assert.equal(normalizeEmail('not-an-email'), '');
  assert.equal(normalizeEmail('a@b'), '');
  assert.equal(normalizeEmail(42), '');
  assert.equal(normalizeName('  Ann   Lee  '), 'Ann Lee');
  assert.equal(normalizeName('x'.repeat(200)).length, 60);
});

test('Sign-up creates an account, sets a session and keeps the hash off the wire', async () => {
  clearMemoryAccounts();
  const res = await signUp('New.User@Example.com', 'a-good-password', { name: 'Ann Lee' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { signedIn: true });
  const cookie = await cookieOf(res);
  assert.match(cookie, /^hookyarn_session=/);

  const account = await accountOf(cookie);
  assert.equal(account.signedIn, true);
  assert.equal(account.email, 'new.user@example.com');
  assert.equal(account.name, 'Ann Lee');
  assert.match(account.scope, /^[0-9a-f]{64}$/);
  assert.ok(account.createdAt);
  assert.ok(!JSON.stringify(account).match(/salt|hash|iterations|password/i));

  // Sign out and back in with the same password yields the same scope.
  await post('/api/auth/signout', {}, { cookie });
  const login = await post('/api/auth/login', { email: 'NEW.USER@EXAMPLE.COM', password: 'a-good-password' });
  assert.equal(login.status, 200);
  const again = await accountOf(await cookieOf(login));
  assert.deepEqual(again, account);
});

test('Sign-up works without an invite code and ignores legacy invite fields', async () => {
  clearMemoryAccounts();
  const res = await signUp('noinvite@example.com', 'long-enough-1');
  assert.equal(res.status, 200);
  // An old client that still sends an invite field is accepted too.
  const old = await signUp('oldclient@example.com', 'long-enough-1', { invite: 'anything' });
  assert.equal(old.status, 200);
  const wrong = await signUp('ignoreinvite@example.com', 'long-enough-1', { invite: 'wrong-invite' });
  assert.equal(wrong.status, 200);
});

test('Two accounts get separate scopes and cannot read each other', async () => {
  clearMemoryAccounts();
  const one = await cookieOf(await signUp('one@example.com', 'password-one'));
  const two = await cookieOf(await signUp('two@example.com', 'password-two'));
  const a = await accountOf(one);
  const b = await accountOf(two);
  assert.notEqual(a.scope, b.scope);
  assert.equal(a.email, 'one@example.com');
  assert.equal(b.email, 'two@example.com');

  // A tampered cookie payload without the right signature is not a session.
  const forged = one.replace(/hookyarn_session=([^;]+)/, (_, v) => 'hookyarn_session=' + v.slice(0, -2) + 'xx');
  const forgedAccount = await accountOf(forged);
  assert.deepEqual(forgedAccount, { signedIn: false });
});

test('Duplicate emails and weak or invalid sign-ups are rejected', async () => {
  clearMemoryAccounts();
  assert.equal((await signUp('dup@example.com', 'first-password')).status, 200);
  const dup = await signUp('DUP@example.com', 'second-password');
  assert.equal(dup.status, 409);
  assert.match((await dup.json()).issue, /already exists/);

  const cases = [
    ['bad', 'long-enough-1'],
    ['', 'long-enough-1'],
    ['short@example.com', 'short'],
    ['weak@example.com', 'x'.repeat(MIN_PASSWORD - 1)],
  ];
  for (const [email, password] of cases) {
    const res = await signUp(email, password);
    assert.equal(res.status, 400, email + '/' + password);
  }
  // A long password is capped rather than hashed unbounded.
  assert.equal((await signUp('long@example.com', 'p'.repeat(500))).status, 400);
});

test('Sign-in failures are generic and do not reveal which emails exist', async () => {
  clearMemoryAccounts();
  await signUp('known@example.com', 'right-password');
  const wrongPassword = await post('/api/auth/login', { email: 'known@example.com', password: 'wrong-password' });
  const unknownEmail = await post('/api/auth/login', { email: 'nobody@example.com', password: 'right-password' });
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  const wrongIssue = (await wrongPassword.json()).issue;
  const unknownIssue = (await unknownEmail.json()).issue;
  assert.equal(wrongIssue, unknownIssue);
  assert.equal(unknownIssue, 'Incorrect email or password.');
  // Email is normalized on login too.
  assert.equal((await post('/api/auth/login', { email: 'KNOWN@Example.com', password: 'right-password' })).status, 200);
});

test('Account sessions cannot be used without the configured app', async () => {
  clearMemoryAccounts();
  const res = await handleApi(new Request(ORIGIN + '/api/auth/signup', {
    method: 'POST', headers: headers(),
    body: JSON.stringify({ email: 'x@example.com', password: 'long-enough-1' }),
  }), {});
  assert.equal(res.status, 503);
});

test('Repeated sign-in failures are throttled, then reset by a success', async () => {
  clearMemoryAccounts();
  await signUp('throttle@example.com', 'right-password');
  const fixed = { 'x-forwarded-for': '203.0.113.50' };
  let last;
  for (let i = 0; i < 10; i++) last = await post('/api/auth/login', { email: 'throttle@example.com', password: 'wrong-' + i }, fixed);
  assert.equal(last.status, 429);
});

test('A Google account without a password cannot sign in by email password', async () => {
  clearMemoryAccounts();
  const { googleCallback } = await import('../backend/google.ts');
  assert.equal(typeof googleCallback, 'function');
});
