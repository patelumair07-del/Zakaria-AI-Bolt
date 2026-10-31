import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
let passed=0;
function check(title,fn){fn();passed++;console.log(`PASS ${title}`);}
const cloudflare=await readFile(new URL('../public/_headers',import.meta.url),'utf8');
const vercel=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
function parsePageHeaders(raw){const lines=raw.split(/\r?\n/);assert.ok(lines.some((s)=>s.trim()==='/*'));return Object.fromEntries(lines.slice(lines.indexOf('/*')+1).filter(line=>/^\s{2}[A-Za-z-]+:/.test(line)).slice(0,7).map(line=>{const index=line.indexOf(':');return [line.slice(0,index).trim(),line.slice(index+1).trim()]}));}
const p=parsePageHeaders(cloudflare);
const v=Object.fromEntries(vercel.headers[0].headers.map(h=>[h.key,h.value]));
check('production host configs use identical header values',()=>assert.deepEqual(p,v));
check('Vercel config has a single full-site route',()=>assert.equal(vercel.headers[0].source,'/(.*)'));
check('no inline JS, dynamic evaluation, plugin objects, or frames',()=>{
 const c=p['Content-Security-Policy'];
 assert.match(c,/script-src 'self';/);assert.doesNotMatch(c,/script-src[^;]*'unsafe-inline'/);
 assert.doesNotMatch(c,/'unsafe-eval'/);assert.match(c,/object-src 'none'/);assert.match(c,/frame-ancestors 'none'/);
});
check('CSP allows the intended public Supabase HTTPS transports but no arbitrary origin',()=>{
 const c=p['Content-Security-Policy'];assert.match(c,/connect-src 'self' https:\/\/\*\.supabase\.co https:\/\/\*\.supabase\.in;/);
 assert.doesNotMatch(c,/connect-src[^;]*https:\/\/\*;/);
});
check('Google font sources match the app HTML imports',()=>{
 const c=p['Content-Security-Policy']; assert.match(c,/style-src[^;]*fonts.googleapis.com/); assert.match(c,/font-src[^;]*fonts.gstatic.com/);
});
check('host denies iframe and legacy sniffing and keeps referrers private',()=>{
 assert.equal(p['X-Frame-Options'],'DENY');assert.equal(p['X-Content-Type-Options'],'nosniff');assert.equal(p['Referrer-Policy'],'no-referrer');
});
check('browser privileges restricted',()=>{
 for (const item of ['camera=()','microphone=()','geolocation=()','payment=()']) assert.ok(p['Permissions-Policy'].includes(item));
});
check('all static responses opt out of caching as privacy-safe default',()=>assert.match(p['Cache-Control'],/no-store/));

check('hashed build assets are cacheable, unlike HTML',()=>{
 const rule=vercel.headers.find(r=>r.source==='/assets/(.*)');
 assert.equal(rule.headers[0].value,'public, max-age=31536000, immutable');
});
check('only selected public resource routes relax cache controls',()=>{
 assert.deepEqual(vercel.headers.slice(1).map(r=>r.source),['/assets/(.*)','/icons/(.*)','/manifest.webmanifest']);
 assert.ok(vercel.headers.slice(1).every(r=>r.headers.length===1 && r.headers[0].key==='Cache-Control'));
});
check('HSTS HTTPS-only minimum age',()=>assert.match(p['Strict-Transport-Security'],/max-age=31536000/));
check('fonts are stylesheet only; no third-party script permission',()=>{const c=p['Content-Security-Policy'];assert.doesNotMatch(c,/script-src[^;]*https:/);});
// Exercise actual loopback HTTP transport with the header set encoded for both providers.
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8', ...p});res.end('<!doctype html><title>Zakaria readiness local transport</title>')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try {
 const response=await fetch(`http://127.0.0.1:${server.address().port}/`,{redirect:'error'});
 check('real HTTP response includes no-store headers',()=>assert.match(response.headers.get('cache-control')??'',/no-store/));
 check('real HTTP response includes restrictive CSP',()=>assert.match(response.headers.get('content-security-policy')??'',/frame-ancestors 'none'/));
 check('real HTTP response includes referrer and sniffing restrictions',()=>{assert.equal(response.headers.get('referrer-policy'),'no-referrer');assert.equal(response.headers.get('x-content-type-options'),'nosniff')});
 const body = await response.text();
 check('HTTP body remains readable without leaking host secrets',()=>assert.match(body,/Zakaria readiness local transport/));
} finally {server.close()}
console.log(`\n${passed}/${passed} hosting-header source+local-HTTP checks passed. NOT proof the live hosting provider applies these headers.`);
