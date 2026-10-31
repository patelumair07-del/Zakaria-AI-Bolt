import assert from 'node:assert/strict';
import { validateStagingUrl, inspectStagingResponse, readBoundedHtml } from './check-staging-release.mjs';
let n=0;
function check(label,fn){fn();n++;console.log('PASS',label);}
async function checkAsync(label,fn){await fn();n++;console.log('PASS',label);}
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Strict-Transport-Security':'max-age=31536000','Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; script-src 'self'; connect-src 'self';"};
const html='<!doctype html><div id="root"></div><script type="module" src="/assets/index-aB12.js"></script>';
const good=()=>new Response(html,{status:200,headers});
check('only canonical HTTPS production host roots allowed',()=>assert.equal(validateStagingUrl('https://preview.example.com/'),'https://preview.example.com'));
check('HTTP, local and IP destinations refused',()=>{for(const url of ['http://app.example.com','http://localhost','https://127.0.0.1','https://localhost','https://app.local','https://172.16.1.1','https://[::1]' ])assert.equal(validateStagingUrl(url),null);});
check('path, query, hash and credentials refused',()=>{for(const url of ['https://app.example.com/private','https://app.example.com/?x=1','https://a:b@app.example.com/','https://app.example.com/#fragment','https://app.example.com:8443/'])assert.equal(validateStagingUrl(url),null);});
check('known good host header/body passes structural checks',()=>assert.deepEqual(inspectStagingResponse(good(),html),[]));
check('Vite development shell is not accepted as built React',()=>assert.ok(inspectStagingResponse(good(),html.replace('/assets/index-aB12.js','/src/main.tsx')).length));
check('absent security headers fail the gate',()=>assert.ok(inspectStagingResponse(new Response(html,{status:200}),html).length>6));
check('unsafe JS CSP fails the gate',()=>assert.ok(inspectStagingResponse(new Response(html,{status:200,headers:{...headers,'Content-Security-Policy':headers['Content-Security-Policy']+" script-src 'unsafe-inline';"}}),html).length));
check('host must not cache private application shell',()=>assert.ok(inspectStagingResponse(new Response(html,{status:200,headers:{...headers,'Cache-Control':'public,max-age=3600'}}),html).length));
check('HTML errors do not pass the gate',()=>assert.ok(inspectStagingResponse(new Response(html,{status:404,headers}),html).length));
await checkAsync('bounded HTML reader accepts safe compiled shell',async()=>assert.equal(await readBoundedHtml(good()),html));
await checkAsync('bounded reader rejects advertised oversized response',async()=>await assert.rejects(readBoundedHtml(new Response(html,{headers:{'Content-Length':'600000'}})),/too large/));
await checkAsync('bounded reader rejects actually oversized response',async()=>await assert.rejects(readBoundedHtml(new Response('x'.repeat(10000)),4096),/too large/));
console.log(`\n${n}/${n} staged-release gate tests passed. All host data in these checks is mocked, not a real staging deployment.`);
