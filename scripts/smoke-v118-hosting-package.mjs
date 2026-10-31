/** Fixture/unit tests for v118 static hosting policy; never deploys to the internet. */
import assert from 'node:assert/strict';
import { readFileSync,statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { normalizeStaticSiteUrl,checkHostedStatic } from './check-v118-deployed-static-site.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const r=f=>readFileSync(join(root,'installable-website',f),'utf8');
const headers=r('_headers');const worker=r('sw.js');const html=r('index.html');
let count=0;
function test(n,run){run();count++;console.log('PASS '+n)}
async function asyncTest(n,run){await run();count++;console.log('PASS '+n)}
test('_headers file exists',()=>assert.ok(statSync(join(root,'installable-website/_headers')).size>100));
for(const h of ['X-Content-Type-Options: nosniff','Referrer-Policy: no-referrer','X-Frame-Options: DENY','Permissions-Policy:','frame-ancestors \'none\'','Cache-Control: no-cache, must-revalidate'])test('recommended hosted header '+h,()=>assert.ok(headers.includes(h)));
test('no wildcard network access in CSP',()=>assert.doesNotMatch(headers,/connect-src[^\n]*\*/));
test('no wildcard iframe embedding allowed',()=>assert.doesNotMatch(headers,/frame-ancestors[^\n]*\*/));
test('service worker cache version v118',()=>assert.match(worker,/zakaria-static-offline-v132/));
test('installable HTML is not indexed by default',()=>assert.match(html,/<meta name="robots" content="noindex,nofollow"/));
test('cache-reliability UI offers recheck',()=>assert.match(html,/id="pwa-check"/));
test('browser install starts hidden',()=>assert.match(html,/id="pwa-install" hidden/));
test('readiness requires cache inspection',()=>assert.match(html,/await caches\.keys\(\)/));
test('readiness requires actual SW controller',()=>assert.match(html,/navigator\.serviceWorker\.controller/));
test('readiness verifies icon and shell bytes available',()=>assert.match(html,/await store\.match\(new URL\(file,root\)\.href\)/));
test('offline fallback limited to versioned cache',()=>assert.match(worker,/caches\.open\(CACHE\)/));
test('no offline fallback for unknown API routes',()=>assert.match(worker,/u\.pathname !== home && u\.pathname !== scope\.pathname/));
for(const url of ['http://host.example/','https://localhost/','https://127.0.0.1/','https://host.example/?token=123','https://u:p@host.example/','https://host.example/#hash','ftp://host.example/','https://host.example:444/'])test('unsafe hosted URL refused '+url,()=>assert.throws(()=>normalizeStaticSiteUrl(url)));
test('root URL normalized',()=>assert.equal(normalizeStaticSiteUrl('https://site.example').href,'https://site.example/'));
test('nested PWA path normalized',()=>assert.equal(normalizeStaticSiteUrl('https://site.example/project/index.html').href,'https://site.example/project/'));
const bodies=new Map([['index.html',new TextEncoder().encode(html)],['sw.js',new TextEncoder().encode(worker)],['manifest.webmanifest',readFileSync(join(root,'installable-website/manifest.webmanifest'))],['icons/icon-192.png',readFileSync(join(root,'installable-website/icons/icon-192.png'))],['icons/icon-512.png',readFileSync(join(root,'installable-website/icons/icon-512.png'))]]);
const head=new Headers({'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','content-security-policy':"frame-ancestors 'none'; default-src 'none'"});
const get=async url=>{const p=url.pathname.split('/project/')[1];return {ok:true,url:url.href,status:200,headers:head,arrayBuffer:async()=>bodies.get(p)};};
await asyncTest('mocked hosted static site passes all five file contracts',async()=>{const x=await checkHostedStatic('https://site.example/project/',{get});assert.equal(x.files,5);assert.deepEqual(x.warnings,[])});
await asyncTest('wrong hosted worker build is rejected',async()=>{const bad=async url=>{const x=await get(url);if(url.pathname.endsWith('sw.js'))x.arrayBuffer=async()=>new TextEncoder().encode('old revision');return x};await assert.rejects(()=>checkHostedStatic('https://site.example/project/',{get:bad}),/not v132/)});
await asyncTest('missing hosted file is rejected',async()=>{const bad=async url=>url.pathname.endsWith('index.html')?{ok:false,status:404}:get(url);await assert.rejects(()=>checkHostedStatic('https://site.example/project/',{get:bad}),/HTTP 404/)});
console.log(`v118 hosted static packaging and read-only validator: ${count}/${count} passed; no live site tested.`);
