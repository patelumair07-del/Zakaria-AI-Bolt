/* v117: mocked service-worker event-level tests. NOT a browser install/HTTPS test. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
const root=fileURLToPath(new URL('../',import.meta.url));
const code=readFileSync(join(root,'installable-website/sw.js'),'utf8');
const hooks=new Map();
const records={opened:[], added:[], deleted:[], fetched:[], claimed:0, skipped:0};
let live=false;
const cache={
 addAll:async paths=>{records.added.push(...paths)},
 match:async req=>{
  const path=typeof req==='string'?req:new URL(req.url).pathname.replace('/zakaria/','./');
  return records.added.includes(path)?{cached:true,path}:undefined;
 }
};
const caches={
 open:async name=>{records.opened.push(name);return cache},
 keys:async()=>['zakaria-static-offline-v117','zakaria-static-offline-v132','unrelated-app-cache'],
 delete:async name=>{records.deleted.push(name);return true},
 match:cache.match
};
const mockFetch=async req=>{
 records.fetched.push(req.url);
 if(!live)throw Error('offline');
 return {ok:true,cached:false,url:req.url};
};
const self={location:{origin:'https://sample.example'},registration:{scope:'https://sample.example/zakaria/'},addEventListener:(name,handler)=>hooks.set(name,handler),skipWaiting:async()=>{records.skipped++},clients:{claim:async()=>{records.claimed++}}};
runInNewContext(code,{self,caches,fetch:mockFetch,URL,Promise,Error});
let total=0;
async function test(label,run){await run();total++;console.log('PASS '+label)}
const event=name=>{
 let promise;let result;
 const e={waitUntil:p=>{promise=p},respondWith:p=>{result=p}};
 return {handler:hooks.get(name),e,wait:()=>promise,answer:()=>result};
};
await test('install handler registered',()=>assert.equal(typeof hooks.get('install'),'function'));
await test('activate handler registered',()=>assert.equal(typeof hooks.get('activate'),'function'));
await test('fetch handler registered',()=>assert.equal(typeof hooks.get('fetch'),'function'));
{
 const a=event('install');a.handler(a.e);await a.wait();
 await test('install opens versioned cache',()=>assert.deepEqual(records.opened,['zakaria-static-offline-v132']));
 await test('install caches only four static assets',()=>assert.deepEqual(records.added,['./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png']));
 await test('install activates immediately',()=>assert.equal(records.skipped,1));
}
{
 const a=event('activate');a.handler(a.e);await a.wait();
 await test('old app cache deleted',()=>assert.deepEqual(records.deleted,['zakaria-static-offline-v117']));
 await test('unrelated cache remains',()=>assert.ok(!records.deleted.includes('unrelated-app-cache')));
 await test('new app cache remains',()=>assert.ok(!records.deleted.includes('zakaria-static-offline-v132')));
 await test('claim controlled clients',()=>assert.equal(records.claimed,1));
}
const req=(url,{method='GET',mode='same-origin'}={})=>({url,method,mode});
async function route(request){const a=event('fetch');a.handler({...a.e,request});return a.answer()}
await test('POST is not intercepted',async()=>assert.equal(await route(req('https://sample.example/zakaria/index.html',{method:'POST'})),undefined));
await test('external GET is not intercepted',async()=>assert.equal(await route(req('https://outside.example/zakaria/index.html')),undefined));
await test('out-of-scope GET is not intercepted',async()=>assert.equal(await route(req('https://sample.example/admin')),undefined));
await test('offline navigation uses cached HTML',async()=>{const p=await route(req('https://sample.example/zakaria/',{mode:'navigate'})); assert.deepEqual(await p,{cached:true,path:'./index.html'})});
await test('online navigation returns live website',async()=>{live=true;const p=await route(req('https://sample.example/zakaria/index.html',{mode:'navigate'})); const result=await p;assert.equal(result.cached,false);live=false});
await test('offline icon comes from static cache',async()=>{const p=await route(req('https://sample.example/zakaria/icons/icon-192.png'));assert.equal((await p).cached,true)});
await test('private answer path is not cached',async()=>{const p=await route(req('https://sample.example/zakaria/private-answer'));assert.equal(p,undefined)});
await test('no runtime extra assets cached',()=>assert.equal(records.added.length,4));
await test('offline navigation was attempted over network once',()=>assert.ok(records.fetched.some(u=>u==='https://sample.example/zakaria/')));
console.log(`v117 mocked PWA cache lifecycle: ${total}/${total} passed; real HTTPS browser install NOT verified.`);
