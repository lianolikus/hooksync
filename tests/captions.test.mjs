import assert from 'node:assert/strict';
import test from 'node:test';
import {handleApi} from '../backend/index.ts';
import {sessionCookie, withSession} from './helpers.mjs';
import {captionText, captionSteps, assignPhotos, restoreCounts, resolveSource} from '../src/pattern.js';
const video='npIsh-o9AM0';
const testKey='test-subtitle-token';
const cookie=await sessionCookie({});
async function captions(language='', env={}) {
  const r=await handleApi(new Request('https://local.test/api/captions',{
    method:'POST', headers:{cookie,'Content-Type':'application/json'},
    body:JSON.stringify({video,language,source:'private notes',url:'https://example.org'}),
  }),withSession(env));
  assert.equal(r.status,200);
  return r.json();
}
const data={
  video_id:video,language:'en',auto_generated:false,
  segments:[{start:0,text:'Chain 9.'},{start:61.9,text:'<b>Row 1</b> work 8 sc.'},{start:61.9,text:'Row 1 work 8 sc.'}],
};
test('Use native captions first and reject cross-host tracks',async t=>{
  const tracks=[{languageCode:'en',baseUrl:'https://example.org/api/timedtext?v='+video},
    {languageCode:'en',baseUrl:'https://www.youtube.com/api/timedtext?v='+video}];
  const mock=t.mock.method(globalThis,'fetch',async url=>String(url).includes('/watch?')
    ?Response.json({captionTracks:tracks})
    :Response.json({events:[{tStartMs:92000,segs:[{utf8:'Turn.'}]}]}));
  const out=await captions('en');
  assert.equal(out.provider,'youtube');
  assert.equal(out.transcript,'[1:32] Turn.');
  assert.equal(mock.mock.callCount(),2);
  assert.equal(mock.mock.calls[1].arguments[0].hostname,'www.youtube.com');
});
test('Empty YouTube tracks fall back to real timed segments using a separate optional key',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async url=>String(url).includes('youtube.com')
    ? new Response('') : Response.json(data));
  const out=await captions('en',{SUBTEXT_API_KEY:testKey,HOOKYARN_VAULT_KEY:'unrelated'});
  assert.equal(out.provider,'subtext');
  assert.equal(out.transcript,'[0:00] Chain 9.\n[1:01] Row 1 work 8 sc.');
  const [url,opts] = mock.mock.calls.at(-1).arguments;
  assert.deepEqual([...url.searchParams.keys()],['video','format','timestamps','lang']);
  assert.equal(url.origin,'https://subtextapi.com');
  assert.equal(opts.redirect,'error');
  assert.equal(opts.headers.Authorization,'Bearer '+testKey);
  assert.equal(mock.mock.calls[0].arguments[1].headers,undefined);
  assert.ok(!JSON.stringify(out).includes(testKey));
});
test('Subtitles must match the selected video, language and length',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json(data));
  assert.match((await captions('uk')).issue,/language/);
  for(const invalid of [{video_id:'other'},{segments:[]},{truncated:true},{segments:[{start:1,text:'a'.repeat(45001)}]}]) {
    mock.mock.mockImplementation(async()=>Response.json({...data,...invalid}));
    assert.ok((await captions()).issue);
  }
  mock.mock.mockImplementation(async()=>new Response('limit',{status:429}));
  assert.match((await captions()).issue,/busy/);
});
test('SRT and WebVTT preserve the correct times in the fallback guide',()=>{
  for(const src of ['WEBVTT\n\n00:06.100 --> 00:10.000\nChain 9\n\n01:01.600 --> 01:05.700\nRow 1 work 8 stitches',
    '1\r\n00:00:06,100 --> 00:00:10,000\r\nChain 9\r\n\r\n2\r\n00:01:01,600 --> 00:01:05,700\r\nRow 1 work 8 stitches']){
    const rows=captionSteps(captionText(src));
    assert.deepEqual(rows.map(x=>x.seconds),[6,61]);
    assert.ok(rows.every(r=>r.count===0));
  }
  assert.equal(captionSteps('[0:10] Please subscribe.').length,0);
});
test('Printed counts, size columns and photo references remain attached to their rows',()=>{
  const text='Sizes: S, M, L\nRow 1: 10 (12, 14) sc (12)\nRows 2–4: sc across (12)';
  const selected=resolveSource(text,['S','M','L'],'M');
  assert.match(selected,/Row 1: 12 sc/);
  const rows=restoreCounts(Array.from({length:4},()=>({count:10,page:1})),selected);
  assert.deepEqual(rows.map(x=>x.count),[12,12,12,12]);
  const photos=assignPhotos([{id:'cover',finished:true},{id:'detail',row:3}],[],rows);
  assert.deepEqual(photos.map(x=>x.row),[0,3]);
});

test('Pasted YouTube timestamps and numeric stitch totals survive cleanup',()=>{
  const transcript=captionText('0:05\nChain 9\n1:23\nRow 1 work 8 stitches\n2:05 Turn.');
  assert.equal(transcript,'[0:05] Chain 9\n[1:23] Row 1 work 8 stitches\n[2:05] Turn.');
  assert.equal(captionText(transcript),transcript);
  assert.equal(captionText('1\n00:01:12,030 --> 00:01:14,030\n12'),'[00:01:12] 12');
});
test('Only valid YouTube links yield IDs, without query parameters or user data',async()=>{
  const {videoId,timeLabel}=await import('../src/pattern.js');
  for(const base of ['youtu.be/','www.youtube.com/watch?v=','https://m.youtube.com/shorts/','https://www.youtube.com/embed/'])
    assert.equal(videoId(base+video),video);
  assert.equal(videoId('https://example.com/watch?v='+video),'');
  assert.equal(videoId('https://youtu.be/'+video+'?si=personal'),video);
  assert.equal(timeLabel(1148),'19:08');
});
