import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { handleApi } from '../backend/index.ts';
import { withSession, sessionCookie } from './helpers.mjs';
import { estimateMeters, meterageToSkeins, estimateWeight, stitchLength } from '../src/yarn.js';
import { pushSnapshot, restoreSnapshot, snapshotOf, sameSnapshot, JOURNAL_LIMIT } from '../src/journal.js';

const key = randomBytes(24).toString('hex');
const env = {
  HOOKYARN_VAULT_KEY: key,
  HOOKYARN_BASE_URL: 'https://api.entrim.ai/v1',
  HOOKYARN_MODEL_ID: 'deepseek-ai/DeepSeek-V4.1-Flash-1214',
};

test('Yarn calculator rounds up and never returns zero for real input', () => {
  // Pattern rows: 10 rows of 20 sts, single crochet.
  const meters = estimateMeters({ rows: Array.from({ length: 10 }, () => ({ count: 20 })), stitchFactor: 1 });
  assert.equal(meters, Math.ceil(200 * stitchLength(1, 1) * 1.12));
  assert.ok(meters > 0);
  // Repeats multiply.
  const repeated = estimateMeters({ rows: [{ count: 20, repeat: 5 }], stitchFactor: 1 });
  const single = estimateMeters({ rows: [{ count: 20 }], stitchFactor: 1 });
  assert.ok(repeated > single);
  // Taller stitches use more yarn.
  assert.ok(
    estimateMeters({ rows: [{ count: 20 }], stitchFactor: 2 }) >
      estimateMeters({ rows: [{ count: 20 }], stitchFactor: 1 })
  );
  // By dimensions.
  const area = estimateMeters({ widthCm: 30, lengthCm: 30, stitchFactor: 1 });
  assert.ok(area > 0);
  // Missing data is null, not NaN.
  assert.equal(estimateMeters({}), null);
  assert.equal(estimateMeters({ rows: [] }), null);
  // Junk is ignored.
  assert.equal(estimateMeters({ rows: [{ count: 'x' }] }), null);
});

test('Skeins and weight are rounded up and guarded', () => {
  assert.equal(meterageToSkeins(200, 170), 2);
  assert.equal(meterageToSkeins(170, 170), 1);
  assert.equal(meterageToSkeins(0, 170), null);
  assert.equal(meterageToSkeins(200, 0), null);
  assert.equal(estimateWeight(200, 100), 200);
  assert.equal(estimateWeight(200, 0), null);
});

test('Journal snapshots dedupe consecutive states and stay bounded', () => {
  const base = { id: 'p1', row: 3, stitch: 4, done: false, hook: '4 mm', yarn: 'Cotton', notes: '', rows: [{}, {}, {}, {}] };
  let journal = [];
  journal = pushSnapshot(journal, base);
  assert.equal(journal.length, 1);
  // Same state twice does not add an entry.
  journal = pushSnapshot(journal, base);
  assert.equal(journal.length, 1);
  // A real change adds one, newest first.
  journal = pushSnapshot(journal, { ...base, row: 4 });
  assert.equal(journal.length, 2);
  assert.equal(journal[0].row, 4);
  // Bounded.
  for (let i = 0; i < JOURNAL_LIMIT + 15; i++) journal = pushSnapshot(journal, { ...base, row: 1 + (i % 50), stitch: i });
  assert.equal(journal.length, JOURNAL_LIMIT);
});

test('Stitch clicks on the same row update the top entry instead of flooding the journal', () => {
  const base = { id: 'p1', row: 3, stitch: 0, done: false, hook: '4 mm', yarn: 'Cotton', notes: '', rows: [{}, {}, {}, {}] };
  let journal = pushSnapshot([], base);
  for (let i = 1; i <= 23; i++) journal = pushSnapshot(journal, { ...base, stitch: i });
  assert.equal(journal.length, 1);
  assert.equal(journal[0].stitch, 23);
  // Moving to the next row keeps the previous row's final count as its own entry.
  journal = pushSnapshot(journal, { ...base, row: 4, stitch: 0 });
  assert.equal(journal.length, 2);
  assert.equal(journal[1].stitch, 23);
});

test('Restoring a snapshot rolls back progress and caps the row', () => {
  const project = { id: 'p1', row: 5, stitch: 9, done: true, hook: '5 mm', yarn: 'Wool', notes: 'now', progressPhoto: 'data:x', rows: [{}, {}, {}] };
  const snap = { at: '', row: 2, stitch: 3, done: false, hook: '4 mm', yarn: 'Cotton', notes: 'then', photo: true };
  const back = restoreSnapshot(project, snap);
  assert.equal(back.row, 2);
  assert.equal(back.stitch, 3);
  assert.equal(back.done, false);
  assert.equal(back.hook, '4 mm');
  assert.equal(back.notes, 'then');
  assert.equal(back.progressPhoto, 'data:x');
  // A snapshot taken without a photo clears it.
  assert.equal(restoreSnapshot(project, { ...snap, photo: false }).progressPhoto, '');
  // A row beyond the pattern is clamped.
  assert.equal(restoreSnapshot(project, { ...snap, row: 99 }).row, 3);
  // Snapshot comparison treats the photo flag as data.
  assert.equal(sameSnapshot({ ...snap }, { ...snap, photo: false }), false);
});

const explain = { explanation: 'Work two single crochet in each stitch.', steps: ['Find the next stitch.', 'Place two sc.'], stitches: '2 × 10 = 20 sts' };
const ok = (content) => Response.json({ choices: [{ message: { content: JSON.stringify(content) } }] });

async function call(data) {
  const cookie = await sessionCookie({});
  const res = await handleApi(new Request('https://hookyarn.test/api/assist', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify(data),
  }), withSession(env));
  return { status: res.status, ...(await res.json()) };
}

test('Explain mode returns structured steps and honors the requested language', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ok(explain));
  const data = await call({ mode: 'explain', source: 'Row 5: 2 sc in each st (20)', notes: 'Row 5', lang: 'ru' });
  assert.deepEqual(data.result, explain);
  const [address, options] = mock.mock.calls[0].arguments;
  assert.equal(address, 'https://api.entrim.ai/v1/chat/completions');
  const body = JSON.parse(options.body);
  assert.equal(body.model, env.HOOKYARN_MODEL_ID);
  assert.match(body.messages[0].content, /Russian/);
  assert.equal(body.thinking.type, 'disabled');
  const prompt = JSON.parse(body.messages[1].content);
  assert.equal(prompt.task, 'explain');
  assert.equal(prompt.row, 'Row 5');
  assert.match(prompt.text, /2 sc in each st/);
  // The key never leaks back to the client.
  assert.ok(!JSON.stringify(data).includes(key));
});

test('Explain mode reports a safe failure when the model gives an unusable shape', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ok({ explanation: '', steps: [] }));
  const data = await call({ mode: 'explain', source: 'Row 5' });
  assert.ok(data.issue);
  assert.equal(data.result, undefined);
});

test('Explain mode rejects an empty source and out-of-range notes', async () => {
  assert.equal((await call({ mode: 'explain' })).status, 400);
  assert.equal((await call({ mode: 'explain', notes: 'x'.repeat(1801), source: 'Row' })).status, 400);
});
