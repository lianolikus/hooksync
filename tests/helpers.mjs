// Shared test helpers: tests authenticate through the real sign-up endpoint and
// send the resulting signed cookie, exactly like a browser does.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { handleApi } from '../backend/index.ts';

export const SESSION_SECRET = 'hookyarn-test-session-secret-0123456789abcdef';
export const GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
export const GOOGLE_CLIENT_SECRET = 'test-google-client-secret';
export const ORIGIN = 'https://hookyarn.test';

export function withSession(env) {
  return {
    HOOKYARN_SESSION_SECRET: SESSION_SECRET,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    ...env,
  };
}

export function uniqueEmail(prefix = 'user') {
  return prefix + '-' + randomBytes(6).toString('hex') + '@example.com';
}

export async function signUp(env, email, password = 'test-password-1', name = '') {
  const res = await handleApi(new Request(ORIGIN + '/api/auth/signup', {
    method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN },
    body: JSON.stringify({ email, password, name }),
  }), withSession(env));
  const setCookie = res.headers.get('set-cookie') || '';
  return { res, cookie: setCookie.split(';')[0] };
}

export async function sessionCookie(env) {
  const { res, cookie } = await signUp(env, uniqueEmail());
  assert.equal(res.status, 200);
  assert.match(cookie, /^hookyarn_session=/);
  return cookie;
}

export async function call(env, path, data, { cookie = '', origin = ORIGIN, method } = {}) {
  const request = new Request(ORIGIN + '/api/' + path, {
    method: method || (data ? 'POST' : 'GET'),
    headers: { 'content-type': 'application/json', origin, ...(cookie && { cookie }) },
    ...(data && { body: JSON.stringify(data) }),
  });
  return handleApi(request, withSession(env));
}
