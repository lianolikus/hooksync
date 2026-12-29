// Shared test helpers: tests authenticate through the real password endpoint and
// send the resulting signed cookie, exactly like a browser does.
import assert from 'node:assert/strict';
import { handleApi } from '../backend/index.ts';

export const SESSION_SECRET = 'hookyarn-test-session-secret-0123456789abcdef';
export const APP_PASSWORD = 'test-app-password';
export const ORIGIN = 'https://hookyarn.test';

export function withSession(env) {
  return { HOOKYARN_SESSION_SECRET: SESSION_SECRET, HOOKYARN_APP_PASSWORD: APP_PASSWORD, ...env };
}

export async function signIn(env, password = APP_PASSWORD, origin = ORIGIN) {
  const res = await handleApi(new Request(origin + '/api/auth', {
    method: 'POST', headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify({ password }),
  }), withSession(env));
  const setCookie = res.headers.get('set-cookie') || '';
  return { res, cookie: setCookie.split(';')[0] };
}

export async function sessionCookie(env) {
  const { res, cookie } = await signIn(env);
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
