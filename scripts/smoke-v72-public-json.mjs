import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readPublicRestJson } from '../src/features/public-rest-client.ts';

let count = 0;
async function test(name, fn) { await fn(); count++; console.log('PASS ' + name); }
const resp = (body, headers = {}) => new Response(body, { status: 200, headers: { 'content-type': 'application/json', ...headers } });
await test('small JSON accepted', async () => assert.deepEqual(await readPublicRestJson(resp('{"ok":true}'), 1024), { ok: true }));
await test('Unicode JSON accepted at exact bytes', async () => {
  const raw = '{"word":"سلام"}'; const size = new TextEncoder().encode(raw).length;
  assert.deepEqual(await readPublicRestJson(resp(raw), Math.max(1024, size)), { word:'سلام' });
});
await test('oversized content-length rejected', async () => assert.rejects(readPublicRestJson(resp('{}', { 'content-length':'4000' }),1024), /allowed size/));
await test('invalid content-length rejected', async () => assert.rejects(readPublicRestJson(resp('{}', { 'content-length':'not-a-number' }),1024), /allowed size/));
await test('oversized actual streaming body rejected despite no declared length', async () => assert.rejects(readPublicRestJson(resp('"'+'x'.repeat(2048)+'"'),1024), /allowed size/));
await test('declared size does not bypass actual size cap', async () => {
 const stream=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('"'+'x'.repeat(2048)+'"'));c.close();}});
 await assert.rejects(readPublicRestJson(new Response(stream,{headers:{'content-length':'2'}}),1024),/allowed size/);
});
await test('empty body rejected', async()=>assert.rejects(readPublicRestJson(resp(''),1024),/empty/));
await test('malformed JSON rejected', async()=>assert.rejects(readPublicRestJson(resp('{bad'),1024),SyntaxError));
await test('non-UTF8 body rejected', async()=>assert.rejects(readPublicRestJson(resp(new Uint8Array([255,254,253])),1024)));
await test('1-byte response limit refused',async()=>assert.throws(()=>readPublicRestJson(resp('{}'),1),/Invalid public/));
await test('16MB+ response limit refused',async()=>assert.throws(()=>readPublicRestJson(resp('{}'),16*1024*1024+1),/Invalid public/));
await test('NaN response limit refused',async()=>assert.throws(()=>readPublicRestJson(resp('{}'),NaN),/Invalid public/));
await test('exact 1024 byte valid JSON accepted',async()=>{const raw='"'+'x'.repeat(1022)+'"'; assert.equal((await readPublicRestJson(resp(raw),1024)).length,1022);});
await test('unexpected top-level JSON remains caller responsibility', async()=>assert.equal(await readPublicRestJson(resp('null'),1024),null));
await test('all user-facing REST JSON readers have a byte ceiling',async()=>{
 for(const name of ['saved-conversations-api.ts','community-alerts-api.ts','account-api.ts','review-proposals-api.ts']){
  const code=fs.readFileSync(new URL('../src/features/'+name,import.meta.url),'utf8');
  assert.ok(code.includes('readPublicRestJson'),name);
  assert.doesNotMatch(code, /response\.json\(/,name);
 }
});
await test('shared fetch forbids redirect and cookie forwarding',async()=>{
 const code=fs.readFileSync(new URL('../src/features/public-rest-client.ts',import.meta.url),'utf8');
 assert.match(code,/redirect: "error"/);assert.match(code,/credentials: "omit"/);
});
console.log(`v72 bounded browser JSON response tests passed: ${count}/${count}`);
