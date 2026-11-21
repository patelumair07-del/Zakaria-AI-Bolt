import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readBoundedJsonResponse } from '../supabase/functions/_shared/bounded-json-response.ts';
let checks = 0;
async function check(name, fn) { await fn(); checks++; console.log(`PASS ${name}`); }
const make=(text, options={})=>new Response(text,{status:200,...options});
await check('valid provider JSON reads',async()=>assert.deepEqual(await readBoundedJsonResponse(make('{"ok":true}')),{ok:true}));
await check('valid multi-byte UTF-8 is accepted',async()=>assert.deepEqual(await readBoundedJsonResponse(make('{"message":"السلام"}')),{message:'السلام'}));
await check('content-length over cap fails early',async()=>await assert.rejects(()=>readBoundedJsonResponse(make('a'.repeat(12)),6),/size/));
await check('exact byte boundary allowed',async()=>assert.deepEqual(await readBoundedJsonResponse(make('{"x":1}'),7),{x:1}));
await check('one extra body byte fails',async()=>await assert.rejects(()=>readBoundedJsonResponse(make('{"x":1}'),6),/size/));
await check('empty body fails',async()=>await assert.rejects(()=>readBoundedJsonResponse(make('')),/empty/));
await check('invalid JSON fails',async()=>await assert.rejects(()=>readBoundedJsonResponse(make('{broken}'),100),SyntaxError));
await check('malformed content-length fails',async()=>await assert.rejects(()=>readBoundedJsonResponse(make('{}',{headers:{'Content-Length':'-1'}})),/size/));
await check('huge header number fails',async()=>await assert.rejects(()=>readBoundedJsonResponse(make('{}',{headers:{'Content-Length':'999999999999999999999999'}})),/size/));
await check('invalid byte cap fails',async()=>await assert.rejects(()=>readBoundedJsonResponse(make('{}'),0),/Invalid/));
await check('body chunks enforced if header lacks content-length',async()=>{
 const body=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{"ok":')); c.enqueue(new TextEncoder().encode('true}')); c.close()}});
 await assert.rejects(()=>readBoundedJsonResponse(new Response(body),5),/size/);
});
await check('streamed response accepted without content-length',async()=>{
 const body=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{"ok":')); c.enqueue(new TextEncoder().encode('true}')); c.close()}});
 assert.deepEqual(await readBoundedJsonResponse(new Response(body),11),{ok:true});
});
await check('invalid UTF-8 fails without replacement',async()=>{
 const body=new ReadableStream({start(c){c.enqueue(new Uint8Array([0xff])); c.close()}});
 await assert.rejects(()=>readBoundedJsonResponse(new Response(body)),TypeError);
});
await check('upstream abort cancels a stalled reader without waiting for the upstream cancel callback',async()=>{
 const controller=new AbortController();
 let calls=0;
 const response=new Response(new ReadableStream({cancel(){calls++;return new Promise(()=>{});}}));
 const result=readBoundedJsonResponse(response,1024,controller.signal);
 controller.abort();
 await assert.rejects(result,{name:'AbortError'});
 assert.equal(calls,1);
 assert.equal(response.body.locked,false);
});
await check('abort must reject even a syntactically complete JSON prefix without EOF',async()=>{
 const controller=new AbortController();
 const response=new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{"ok":true}'));}}));
 const result=readBoundedJsonResponse(response,1024,controller.signal);
 await Promise.resolve();
 controller.abort();
 await assert.rejects(result,{name:'AbortError'});
 assert.equal(response.body.locked,false);
});
await check('successful bounded JSON still works with a live deadline signal',async()=>{
 const controller=new AbortController();
 const response=Response.json({ok:true});
 assert.deepEqual(await readBoundedJsonResponse(response,1024,controller.signal),{ok:true});
 assert.equal(response.body.locked,false);
 controller.abort();
});
const edge=await readFile(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url),'utf8');
await check('Groq rejects upstream redirects', async()=>assert.match(edge,/redirect: "error"/));
await check('Groq sends no browser credentials', async()=>assert.match(edge,/credentials: "omit"/));
await check('Groq never caches request content', async()=>assert.match(edge,/cache: "no-store"/));
await check('Groq uses bounded reader', async()=>assert.match(edge,/groqData = await readBoundedJsonResponse\(groqResponse, 128 \* 1024, controller\.signal\)/));
await check('Groq cancels deadline after JSON read', async()=>assert.match(edge,/groqData = await readBoundedJsonResponse\(groqResponse, 128 \* 1024, controller\.signal\);[\s\S]*?finally \{\s*clearTimeout\(timeout\)/));
console.log(`Groq response-bound tests: ${checks}/${checks} passed.`);
