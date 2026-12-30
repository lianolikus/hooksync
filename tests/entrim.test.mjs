import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { handleApi } from '../backend/index.ts';
import { withSession, sessionCookie } from './helpers.mjs';

const url = 'https://api.entrim.ai/v1/chat/completions';
const model = 'deepseek-ai/DeepSeek-V4.1-Flash-1214';
const key = randomBytes(24).toString('hex');
const env = {
  HOOKYARN_VAULT_KEY: key,
  HOOKYARN_BASE_URL: 'https://api.entrim.ai/v1',
  HOOKYARN_MODEL_ID: model,
};
const endpoint = 'https://hookyarn.test';
const ok = (content) => Response.json({
  choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }],
});

let cookiePromise;
async function call(env, path, data, { signedIn = true, origin = endpoint, method } = {}) {
  const cookie = signedIn ? await (cookiePromise ??= sessionCookie({})) : '';
  const request = new Request(endpoint + '/api/' + path, {
    method: method || (data ? 'POST' : 'GET'),
    headers: { 'content-type': 'application/json', origin, ...(cookie && { cookie }) },
    ...(data && { body: JSON.stringify(data) }),
  });
  const response = await handleApi(request, withSession(env));
  assert.match(response.headers.get('cache-control'), /no-store/);
  const text = await response.text();
  assert.ok(!text.includes(key));
  return { status: response.status, ...JSON.parse(text) };
}

test('Server settings expose just the model and state, never the secret', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ok('Hello!'));
  const anon = await call(env, 'entrim', undefined, { signedIn: false });
  assert.deepEqual(anon, { status: 200, configured: true, signedIn: false, model });
  const current = await call(env, 'entrim');
  assert.deepEqual(current, { status: 200, configured: true, signedIn: true, model });
  assert.equal(mock.mock.callCount(), 0);
  assert.deepEqual(await call(env, 'entrim', { test: true }), current);
  const [address, options] = mock.mock.calls[0].arguments;
  assert.equal(address, url);
  assert.equal(options.method, 'POST');
  assert.equal(options.redirect, 'error');
  assert.equal(options.headers.Authorization, 'Bearer ' + key);
  assert.equal(options.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(options.body), { model, messages: [{ role: 'user', content: 'Hello' }] });
});

test('Changes to deployment variables take effect without rebuilding', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ok('Hello!'));
  const other = { HOOKYARN_VAULT_KEY: 'another-sample-token', HOOKYARN_BASE_URL: 'https://api.entrim.ai/v2/',
    HOOKYARN_MODEL_ID: 'example/provider-model' };
  assert.equal((await call(other, 'entrim', { test: true })).model, other.HOOKYARN_MODEL_ID);
  const [address, options] = mock.mock.calls[0].arguments;
  assert.equal(address, 'https://api.entrim.ai/v2/chat/completions');
  assert.equal(options.headers.Authorization, 'Bearer ' + other.HOOKYARN_VAULT_KEY);
  assert.equal(JSON.parse(options.body).model, other.HOOKYARN_MODEL_ID);
});

test('Missing bindings, unsafe URLs and the retired vault format fail closed', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ok('ignored'));
  const configs = Object.keys(env).map(name => ({ ...env, [name]: '' }));
  configs.push({ ...env, HOOKYARN_VAULT_KEY: randomBytes(32).toString('base64') });
  for (const url of ['http://api.entrim.ai/v1', 'https://api.entrim.ai.example.org/v1',
    'https://example.org@api.entrim.ai/v1', 'https://api.entrim.ai/v1?q=override']) {
    configs.push({ ...env, HOOKYARN_BASE_URL: url });
  }
  for (const invalid of configs) {
    assert.equal((await call(invalid, 'entrim')).configured, false);
    assert.equal((await call(invalid, 'entrim', { test: true })).status, 503);
    assert.ok((await call(invalid, 'assist', { mode: 'check', source: '8 sc' })).issue);
  }
  assert.equal(mock.mock.callCount(), 0);
});

test('Provider errors never echo API keys or upstream bodies', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('internal: ' + key, { status: 401 }));
  const result = await call(env, 'entrim', { test: true });
  assert.match(result.issue, /denied access/);
  mock.mock.mockImplementation(async () => ok(key));
  assert.ok((await call(env, 'entrim', { test: true })).issue);
});

test('Anonymous, cross-site, invalid and unconfigured requests do not reach Entrim', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ok('ignored'));
  assert.equal((await call(env, 'entrim', { test: true }, { signedIn: false })).status, 401);
  assert.equal((await call(env, 'entrim', { test: true }, { origin: 'https://different.test' })).status, 403);
  assert.equal((await call(env, 'entrim', { key })).status, 400);
  assert.equal((await call(env, 'entrim', { test: true, key })).status, 400);
  assert.equal((await call(env, 'entrim', undefined, { method: 'DELETE' })).status, 405);
  assert.equal((await call(env, 'assist', { mode: 'check', source: '8 sc' }, { signedIn: false })).status, 401);
  assert.equal((await call(env, 'assist', { mode: 'rescue', source: 'test' })).status, 400);
  assert.equal((await call(env, 'assist', { mode: 'import', source: 'a'.repeat(45001) })).status, 400);
  assert.equal((await call(env, 'captions', { video: 'http://bad-url' })).status, 400);
  assert.match((await call({}, 'assist', { mode: 'generate', source: 'a square' })).issue, /not configured/);
  assert.equal(mock.mock.callCount(), 0);
});

const guide = {
  name: 'Swatch', hook: '4 mm', yarn: 'Cotton', size: '', sizes: [], notes: '', photos: [], issues: [],
  groups: [{ instruction: 'Work 8 sc.', count: 8, repeat: 1, page: 0, seconds: 0 }],
};

test('Generation, import, size estimates and audits share the fixed model and honor language', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ok(guide));
  for (const mode of ['generate', 'import', 'estimate']) {
    const data = await call(env, 'assist', { mode, source: '8 sc', lang: 'uk', model: 'other', key: 'other', baseUrl: 'https://example.org' });
    assert.deepEqual(data.result, guide);
    const [address, opts] = mock.mock.calls.at(-1).arguments;
    assert.equal(address, url);
    assert.equal(opts.headers.Authorization, 'Bearer ' + key);
    const body = JSON.parse(opts.body);
    assert.equal(body.model, model);
    assert.match(body.messages[0].content, /Ukrainian/);
    assert.equal(JSON.parse(body.messages[1].content).task, mode);
  }
  mock.mock.mockImplementation(async () => ok('```json\n{"issues":[]}\n```'));
  const checked = await call(env, 'assist', { mode: 'check', source: '8 sc', lang: 'ru' });
  assert.deepEqual(checked.result, { issues: [] });
  assert.match(JSON.parse(mock.mock.calls.at(-1).arguments[1].body).messages[0].content, /Russian/);
});

test('Photo rescue sends typed image content only to the requested provider and never invents fallback results', async t => {
  const advice = { finding: 'Check the edge', check: 'Count', undo: 'None', evidence: 'Unclear', steps: ['Check'], creative: 'Trim' };
  const mock = t.mock.method(globalThis, 'fetch', async () => ok(advice));
  const data = { mode: 'rescue', images: [{ data: 'AA==', mimeType: 'image/jpeg' }] };
  assert.deepEqual((await call(env, 'assist', data)).result, advice);
  const [address, options] = mock.mock.calls[0].arguments;
  assert.equal(address, url);
  const req = JSON.parse(options.body);
  assert.equal(req.model, model);
  assert.equal(req.messages[1].content[1].image_url.url, 'data:image/jpeg;base64,AA==');
  mock.mock.mockImplementation(async () => new Response('upstream raw error', { status: 400 }));
  const bad = await call(env, 'assist', data);
  assert.match(bad.issue, /image request/);
  assert.equal(bad.result, undefined);
  assert.equal(mock.mock.callCount(), 2);
});

test('Only timestamps from video captions are retained', async t => {
  const { seconds, ...group } = guide.groups[0];
  t.mock.method(globalThis, 'fetch', async () => ok({ ...guide, groups: [{ ...group, cue: 2 }, { ...group, cue: 98 }] }));
  const video = await call(env, 'assist', {
    mode: 'import', source: '[0:03] Begin. [1:12] Work 8 sc.', video: 'abcdef12345',
  });
  assert.deepEqual(video.result.groups.map(g => g.seconds), [72, 0]);
});

test('Truncated, invalid, and rate-limited responses produce safe failures', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ok({ ...guide, groups: [{ count: 'oops' }] }));
  const input = { mode: 'generate', source: 'swatch' };
  assert.ok((await call(env, 'assist', input)).issue);
  mock.mock.mockImplementation(async () => Response.json({ choices: [{ finish_reason: 'length', message: { content: JSON.stringify(guide) } }] }));
  assert.ok((await call(env, 'assist', input)).issue);
  mock.mock.mockImplementation(async () => new Response(key, { status: 429 }));
  assert.match((await call(env, 'assist', input)).issue, /credits/);
});

test('Omitted row ranges are retried once and never presented as a complete import', async t => {
  const input = {mode:'import', source:'Ch 9. Row 1: work 8 sc. Rows 2–5: Ch 1, turn, sc in each st across.'};
  const mock=t.mock.method(globalThis,'fetch',async()=>ok(guide));
  const missing=await call(env,'assist',input);
  assert.match(missing.issue,/omitted/);
  assert.equal(mock.mock.callCount(),2);
  const full={...guide,groups:[guide.groups[0],{...guide.groups[0],repeat:4}]};
  mock.mock.mockImplementation(async()=>ok(full));
  assert.deepEqual((await call(env,'assist',input)).result,full);
});
test('Even an empty model audit catches an unexplained 30 to 28 transition',async t=>{
  t.mock.method(globalThis,'fetch',async()=>ok({issues:[]}));
  const input={mode:'check',lang:'ru',source:JSON.stringify([
    [1,30,'Chain 31, sc from second chain across. Turn.'],
    [2,28,'Ch 1, 1 sc in each sc across. Turn.'],
    [3,26,'Decrease by 2, work sc to end.'],
  ])};
  const {result}=await call(env,'assist',input);
  assert.deepEqual(result.issues.map(i=>[i.row,i.count]),[[2,30]]);
});
test('A video cluster count and the number of rounds are not a row target or garment size',async t=>{
  const {seconds,...step}=guide.groups[0];
  const input={mode:'import',video:'abcdefghijk',source:'[0:02] Make groups of 3. [0:30] You should have 24 stitches.'};
  t.mock.method(globalThis,'fetch',async()=>ok({...guide,size:'4 круга',sizes:['4 круга'],
    groups:[{...step,count:3,cue:1},{...step,count:24,cue:2}]}));
  const {result}=await call(env,'assist',input);
  assert.deepEqual(result.groups.map(g=>[g.seconds,g.count]),[[2,0],[30,24]]);
  assert.deepEqual(result.sizes,[]);
  assert.equal(result.size,'');
});
test('A photo without written directions cannot establish exact hook or size',async t=>{
  t.mock.method(globalThis,'fetch',async()=>ok({...guide,size:'L', sizes:['L']}));
  const {result}=await call(env,'assist',{mode:'import',source:'[Reference image1]',images:[{data:'AA==',mimeType:'image/jpeg'}]});
  assert.deepEqual(result.photos,[{id:'image1',row:0}]);
  assert.equal(result.hook,'');
  assert.deepEqual(result.sizes,[]);
});
test('A large import gets the long function budget, not the old 65 second cutoff', async t => {
  const seen = [];
  const original = AbortSignal.timeout;
  t.mock.method(AbortSignal, 'timeout', (ms) => { seen.push(ms); return original(ms); });
  t.mock.method(globalThis, 'fetch', async () => ok(guide));
  const result = await call(env, 'assist', { mode: 'import', source: 'Swatch. Work 8 sc.' });
  assert.deepEqual(result.result, guide);
  assert.ok(seen.length > 0);
  assert.ok(seen.at(-1) > 200000 && seen.at(-1) <= 290000, 'assist timeout ' + seen.at(-1));
});

test('Scan imports discard nonexistent rows and reserve enough tokens for instructions', async t => {
  const bad={row:32,reason:'nonexistent',count:30,instruction:'Turn.'};
  const mock=t.mock.method(globalThis,'fetch',async()=>ok({...guide,issues:[bad]}));
  const {result}=await call(env,'assist',{mode:'import',source:'Scan 1',images:[{data:'AA==',mimeType:'image/jpeg'}]});
  assert.deepEqual(result.issues,[]);
  const options=JSON.parse(mock.mock.calls[0].arguments[1].body);
  assert.equal(options.thinking.type,'disabled');
  assert.ok(options.max_tokens >= 7600);
});

test('Text imports disable model thinking so the whole token budget goes to the answer', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ok({ ...guide, issues: [] }));
  await call(env, 'assist', { mode: 'import', source: 'Swatch. Work 8 sc.' });
  const options = JSON.parse(mock.mock.calls[0].arguments[1].body);
  assert.equal(options.thinking.type, 'disabled');
  assert.ok(options.max_tokens >= 7600);
});
