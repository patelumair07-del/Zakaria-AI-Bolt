import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
let checks=0;
function check(label,fn){fn();checks++;console.log('PASS '+label)}
const source=await readFile(new URL('../public/sw.js',import.meta.url),'utf8');
const handlers={};
const origin='https://zakaria.example';
const fakeSelf={location:{origin},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting(){},clients:{claim(){}}};
const cacheCalls=[];
const fakeCache={addAll:async()=>{},match:async()=>undefined,put:async(...args)=>cacheCalls.push(args)};
const fakeCaches={open:async()=>fakeCache,match:async()=>undefined,keys:async()=>[]};
let networkHeaders={};
const fakeFetch=async(request)=>{const response=new Response('OK',{status:200,headers:{'content-type':request.url.endsWith('.css')?'text/css':'text/javascript',...networkHeaders}}); Object.defineProperty(response,'type',{value:'basic'}); return response};
vm.runInNewContext(source,{self:fakeSelf,caches:fakeCaches,fetch:fakeFetch,URL,Response,Request,Promise,Headers,Uint8Array});
function caught(url,{method='GET',mode='cors',headers={}}={}){
 let handled=false;let operation;
 handlers.fetch({request:{method,mode,url:new URL(url,origin).href,headers:new Headers(headers)},respondWith(promise){handled=true;operation=promise;}});
 if(operation) operation.catch(()=>{});
 return handled;
}
check('registers fetch handler',()=>assert.equal(typeof handlers.fetch,'function'));
check('caches Vite JS bundles',()=>assert.equal(caught('/assets/index-4d3f.js'),true));
check('caches Vite CSS bundles',()=>assert.equal(caught('/assets/index-4d3f.css'),true));
check('caches app icons',()=>assert.equal(caught('/icons/zakaria-mark.svg'),true));
check('caches manifest',()=>assert.equal(caught('/manifest.webmanifest'),true));
check('does not cache arbitrary private PNG',()=>assert.equal(caught('/private/user-photo.png'),false));
check('does not cache arbitrary private JS',()=>assert.equal(caught('/documents/account.js'),false));
check('does not cache nested arbitrary /assets private paths',()=>assert.equal(caught('/assets/private/secret.png'),false));
check('does not cache private URL with API extension',()=>assert.equal(caught('/api/profile.png'),false));
check('does not cache auth endpoints',()=>assert.equal(caught('/auth/v1/token.js'),false));
check('does not cache Edge calls',()=>assert.equal(caught('/functions/v1/zakaria-ai-chat.js'),false));
check('does not cache cross-origin assets',()=>assert.equal(caught('https://untrusted.example/assets/app.js'),false));
check('does not cache non-GET',()=>assert.equal(caught('/assets/app.css',{method:'POST'}),false));
check('unrelated private navigations bypass app shell fallback',()=>assert.equal(caught('/private-route',{mode:'navigate'}),false));
check('worker upgrades cache generation to purge old broad v1',()=>assert.match(source,/zakaria-shell-v4/));
check('worker refuses caching private/no-store responses',()=>assert.match(source,/private\|no-store/));
check('worker refuses caching auth-varying responses',()=>assert.match(source,/cookie\|authorization/));
async function networkProbe(path, headers={}) {
  networkHeaders=headers;
  let operation; let background;
  handlers.fetch({request:{method:'GET',mode:'cors',url:new URL(path,origin).href,headers:new Headers()},respondWith(p){operation=p},waitUntil(p){background=p}});
  assert.ok(operation, 'expected public static asset intercept');
  await operation;
  await background;
}
async function checkAsync(label, fn) { await fn(); checks++; console.log('PASS '+label); }
await checkAsync('public asset can enter cache', async()=>{
 const before=cacheCalls.length;
 await networkProbe('/assets/public-file.js');
 assert.ok(cacheCalls.length>before);
});
await checkAsync('Cache-Control private is never stored',async()=>{
 const before=cacheCalls.length;
 await networkProbe('/assets/private-header.css',{'cache-control':'private, max-age=100'});
 assert.equal(cacheCalls.length,before);
});
await checkAsync('Cache-Control no-store is never stored',async()=>{
 const before=cacheCalls.length;
 await networkProbe('/assets/no-store-header.js',{'cache-control':'no-store'});
 assert.equal(cacheCalls.length,before);
});
await checkAsync('Vary Cookie is never stored',async()=>{
 const before=cacheCalls.length;
 await networkProbe('/assets/cookie-vary.js',{'vary':'Cookie, Accept-Encoding'});
 assert.equal(cacheCalls.length,before);
});
console.log(`PWA cache boundary checks: ${checks}/${checks} passed.`);
