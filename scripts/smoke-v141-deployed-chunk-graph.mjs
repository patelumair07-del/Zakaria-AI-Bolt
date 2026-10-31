/** v141: read-only deployed Vite JS dependency graph: all HTTP responses mocked. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectDeployedBundleGraph, extractReachableViteChunks, checkDeployedBackendBinding } from './check-v140-deployed-backend-binding.mjs';

const ref = 'abcdefghijklmnopqrst';
const project = `https://${ref}.supabase.co`;
const alternate = 'https://zzzzzzzzzzzzzzzzzzzz.supabase.co';
const website = 'https://staging.example.org';
const publicKey = 'sb_publishable_' + 'x'.repeat(38);
const entry = '/assets/index-Aa112233.js';
const lazy = '/assets/learning-Bb445566.js';
const nested = '/assets/pages/sources-Cc778899.js';
const html = `<html><head><link rel="stylesheet" href="/assets/index-Aa112233.css"></head><body><div id="root"></div><script type="module" src="${entry}"></script></body></html>`;
let count = 0;
async function check(label, fn) { await fn(); console.log(`PASS v141 ${++count}: ${label}`); }
function mock({ code = {}, status = {}, mime = {}, nosniff = {}, redirectAt, htmlBody = html } = {}) {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({url, options});
    const path = url.slice(website.length);
    if (redirectAt === path) throw Error('refused redirect');
    if (path === '/') return new Response(htmlBody, {headers:{'content-type':'text/html; charset=utf-8','x-content-type-options':'nosniff'}});
    if (!(path in code)) throw Error('unavailable');
    return new Response(code[path], {status:status[path]||200,headers:{'content-type':mime[path]??'application/javascript','x-content-type-options':nosniff[path]??'nosniff'}});
  };
  return {calls, fetcher};
}
const execute = m => checkDeployedBackendBinding(website, project+'/', publicKey, ref, m.fetcher);
const blocked = async (m, message) => assert.rejects(execute(m),message);
const good = {[entry]: `import('./learning-Bb445566.js');`,[lazy]: `const endpoint='${project}';`};
await check('relative dynamic Vite import is resolved to same-origin asset', () => assert.deepEqual(extractReachableViteChunks(good[entry],entry),[lazy]));
await check('nested static import resolves relative to importing chunk',()=>assert.deepEqual(extractReachableViteChunks(`import "./sources-Cc778899.js"`, '/assets/pages/a-Aa112233.js'),[nested]));
await check('quoted bare Vite dependency-map filenames resolve safely',()=>assert.deepEqual(extractReachableViteChunks(`__vite__mapDeps(["learning-Bb445566.js"])`,entry),[lazy]));
await check('absolute /assets path is accepted',()=>assert.deepEqual(extractReachableViteChunks(`import("${lazy}")`,entry),[lazy]));
await check('duplicate chunk references are de-duplicated',()=>assert.deepEqual(extractReachableViteChunks(`import('./learning-Bb445566.js'); import('./learning-Bb445566.js')`,entry),[lazy]));
await check('path traversal outside /assets rejected',()=>assert.throws(()=>extractReachableViteChunks(`import('../../admin-Aa112233.js')`,entry),/invalid compiled chunk/));
await check('external javascript import rejected',()=>assert.throws(()=>extractReachableViteChunks(`import("https://evil.example/chunk-Aa112233.js")`,entry),/external JavaScript import/));
await check('good multi-chunk project is accepted',async()=>{const m=mock({code:good});assert.equal(await execute(m),true);assert.deepEqual(m.calls.map(c=>c.url),[website+'/',website+entry,website+lazy]);});
await check('all reads omit credentials, redirects, caching, request headers',async()=>{const m=mock({code:good});await execute(m);for(const {options} of m.calls){assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');assert.equal(options.headers,undefined);}});
await check('project in a lazy-loaded chunk is accepted',async()=>assert.equal(await execute(mock({code:good})),true));
await check('project missing in ALL chunks fails',async()=>blocked(mock({code:{[entry]:good[entry],[lazy]:'console.log("No backend")'}}),/project is absent/));
await check('another project in a lazy-loaded chunk fails',async()=>blocked(mock({code:{[entry]:`const base='${project}'; import('./learning-Bb445566.js')`,[lazy]:`const bad='${alternate}'`}}),/more than one/));
await check('Groq secret inside lazy chunk fails',async()=>blocked(mock({code:{...good,[lazy]:good[lazy]+' gsk_'+'A'.repeat(45)}}),/credential/));
await check('Supabase server secret inside lazy chunk fails',async()=>blocked(mock({code:{...good,[lazy]:good[lazy]+' sb_secret_'+'A'.repeat(35)}}),/credential/));
await check('private key inside lazy chunk fails',async()=>blocked(mock({code:{...good,[lazy]:good[lazy]+' -----BEGIN '+'PRIVATE KEY-----'}}),/credential/));
await check('missing child asset fails, not silently skips',async()=>blocked(mock({code:{[entry]:good[entry]}}),/could not be fetched/));
await check('child script redirected fails',async()=>blocked(mock({code:good,redirectAt:lazy}),/could not be fetched/));
await check('HTML fallback for child script fails',async()=>blocked(mock({code:{...good,[lazy]:'<!doctype html><html>not JS</html>'}}),/misrouted/));
await check('child wrong MIME fails',async()=>blocked(mock({code:good,mime:{[lazy]:'text/html'}}),/unsafe headers/));
await check('child without nosniff fails',async()=>blocked(mock({code:good,nosniff:{[lazy]:''}}),/unsafe headers/));
await check('circular imports do not recurse forever',async()=>{const m=mock({code:{[entry]:good[entry]+`const url='${project}';`,[lazy]:`import('./index-Aa112233.js')`}});assert.equal(await execute(m),true);assert.equal(m.calls.length,3);});
await check('chain of three nested chunks is read',async()=>{const m=mock({code:{[entry]:`import('./pages/sources-Cc778899.js')`,[nested]:`import('../learning-Bb445566.js')`,[lazy]:`const url='${project}'`}});assert.equal(await execute(m),true);assert.equal(m.calls.length,4);});
await check('more than 24 chunks fails closed with bounded reads',async()=>{
 const all={};let previous=entry;
 for (let i=0;i<26;i++){const next=`/assets/file-${String(i).padStart(6,'0')}.js`;all[previous]=`import('${next}')`;previous=next;}
 all[previous]=`const url='${project}'`;
 const m=mock({code:all}); await blocked(m,/too many chunks/);assert.ok(m.calls.length<=25);
});
await check('single JavaScript chunk exceeding 5MiB fails',async()=>blocked(mock({code:{[entry]:`const url='${project}';`+' '.repeat(5*1024*1024)}}),/too large|truncated/));
await check('bad project config makes zero network calls',async()=>{const m=mock({code:good});await assert.rejects(checkDeployedBackendBinding(website,project+'/',publicKey,'z'.repeat(20),m.fetcher),/BLOCKED/);assert.equal(m.calls.length,0);});
await check('multiple assets behind a secret are still rejected',()=>assert.match(inspectDeployedBundleGraph([`const project='${project}'`,`var secret='sk-${'A'.repeat(30)}'`],project).join(),/credential/));
const ci=readFileSync(new URL('../.github/workflows/zakaria-ai-ci.yml',import.meta.url),'utf8');
assert.match(ci,/smoke:v141-chunk-binding/);
assert.ok(ci.indexOf('check-v140-deployed-backend-binding.mjs')<ci.indexOf('check-live-staging-provider.mjs'));
console.log(`v141 deployed JS graph: ${count}/${count} focused scenarios PASS; workflow gating verified; no real network or model calls.`);
