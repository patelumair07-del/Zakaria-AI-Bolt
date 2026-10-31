/** v140: read-only network contract, all HTTPS responses mocked. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { inspectDeployedProjectBinding, checkDeployedBackendBinding } from './check-v140-deployed-backend-binding.mjs';

const ref = 'abcdefghijklmnopqrst';
const project = `https://${ref}.supabase.co`;
const website = 'https://private-preview.example.org';
const publicKey = 'sb_publishable_' + 'x'.repeat(38);
const jsPath = '/assets/index-1a2b3c4d.js';
const html = `<html><head><link rel="stylesheet" href="/assets/index-1a2b3c4d.css"></head><body><div id="root"></div><script type="module" src="${jsPath}"></script></body></html>`;
const bundle = `(()=>{const project="${project}";document.querySelector('#root').textContent="Zakaria AI"})();`;
let count = 0;
async function check(label,fn){await fn();count++;console.log(`PASS v140 ${count}: ${label}`);}
const mock = ({ page = html, script = bundle, jsStatus = 200, jsMime = 'application/javascript', jsNosniff = 'nosniff', noJs = false, redirect = false } = {}) => {
 const calls = [];
 const fetcher = async (url, init) => {
   calls.push({url,init});
   if (url === website + '/') return new Response(page, {headers:{'content-type':'text/html; charset=utf-8','x-content-type-options':'nosniff'}});
   if (url === website + jsPath) {
     if (redirect) throw Error('Redirect refused');
     return new Response(noJs?'<!doctype html><div id="root">fallback</div>':script,{status:jsStatus,headers:{'content-type':jsMime,'x-content-type-options':jsNosniff}});
   }
   throw Error('unexpected external request');
 };
 return {calls, fetcher};
};
const execute = async (m, overrides={}) => checkDeployedBackendBinding(website,project+'/',publicKey,ref,m.fetcher);
const rejects = async (m,pattern, overrides={}) => {
 await assert.rejects(execute(m,overrides),pattern);
};
await check('expected Supabase project is recognized in compiled JS',()=>assert.deepEqual(inspectDeployedProjectBinding(bundle,project),[]));
await check('a missing project fails closed',()=>assert.match(inspectDeployedProjectBinding('var a=1;',project).join(),/absent/));
await check('a DIFFERENT Supabase project fails closed',()=>assert.match(inspectDeployedProjectBinding(`var x="https://${'z'.repeat(20)}.supabase.co";`,project).join(),/absent/));
await check('mixed Supabase projects cannot pass binding check',()=>assert.match(inspectDeployedProjectBinding(bundle+`"https://${'z'.repeat(20)}.supabase.co"`,project).join(),/more than one/));
await check('server-only sb_secret key in deployed JS fails',()=>assert.match(inspectDeployedProjectBinding(bundle+'sb_secret_private_key12345678',project).join(),/credential/));
await check('Groq API key in deployed JS fails',()=>assert.match(inspectDeployedProjectBinding(bundle+'gsk_'+'a'.repeat(40),project).join(),/credential/));
await check('OpenAI-style private API token in deployed JS fails',()=>assert.match(inspectDeployedProjectBinding(bundle+'sk-'+'a'.repeat(40),project).join(),/credential/));
await check('oversized JS cannot pass binding check',()=>assert.match(inspectDeployedProjectBinding('x'.repeat(5*1024*1024+1),project).join(),/oversized/));
await check('complete mocked deployed flow passes without provider requests',async()=>{const m=mock();assert.equal(await execute(m),true);assert.deepEqual(m.calls.map(x=>x.url),[website+'/',website+jsPath]);for (const c of m.calls){assert.equal(c.init.method,'GET');assert.equal(c.init.credentials,'omit');assert.equal(c.init.redirect,'error');assert.equal(c.init.cache,'no-store');assert.equal(c.init.headers,undefined)}});
await check('missing HTTPS website fails before ANY request',async()=>{const m=mock();await assert.rejects(checkDeployedBackendBinding('http://private-preview.example.org',project+'/',publicKey,ref,m.fetcher),/BLOCKED/);assert.equal(m.calls.length,0)});
await check('mismatched expected project ref fails before ANY request',async()=>{const m=mock();await assert.rejects(checkDeployedBackendBinding(website,project+'/',publicKey,'z'.repeat(20),m.fetcher),/BLOCKED/);assert.equal(m.calls.length,0)});
await check('secret-type public key fails before ANY request',async()=>{const m=mock();await assert.rejects(checkDeployedBackendBinding(website,project+'/', 'sb_secret_'+ 'x'.repeat(35),ref,m.fetcher),/BLOCKED/);assert.equal(m.calls.length,0)});
await check('unrecognized staging hostname fails before ANY request',async()=>{const m=mock();await assert.rejects(checkDeployedBackendBinding(website,'https://untrusted.example.org/',publicKey,ref,m.fetcher),/BLOCKED/);assert.equal(m.calls.length,0)});
await check('HTML without a compiled entrypoint fails closed',async()=>{const m=mock({page:'<html>not a React build</html>'});await rejects(m,/single safe compiled/);assert.equal(m.calls.length,1)});
await check('additional inline HTML script is blocked',async()=>{const m=mock({page:html+'<script>malicious()</script>'});await rejects(m,/single safe compiled/);assert.equal(m.calls.length,1)});
await check('JavaScript redirect fails closed',async()=>{const m=mock({redirect:true});await rejects(m,/could not be fetched/);assert.equal(m.calls.length,2)});
await check('JavaScript HTTP 503 fails closed',async()=>{const m=mock({jsStatus:503});await rejects(m,/unsafe headers/)});
await check('HTML fallback pretending to be JS is rejected',async()=>{const m=mock({noJs:true});await rejects(m,/misrouted/)});
await check('wrong JS MIME fails closed',async()=>{const m=mock({jsMime:'text/html'});await rejects(m,/unsafe headers/)});
await check('JS response missing nosniff fails closed',async()=>{const m=mock({jsNosniff:''});await rejects(m,/unsafe headers/)});
const workflow=readFileSync(new URL('../.github/workflows/zakaria-ai-ci.yml',import.meta.url),'utf8');
assert.match(workflow,/Verify DEPLOYED React bundle points to the SAME pinned staging Supabase project[\s\S]*?run: node scripts\/check-v140-deployed-backend-binding\.mjs/);
assert.ok(workflow.indexOf('check-v140-deployed-backend-binding.mjs')<workflow.indexOf('check-staging-chat-cors.mjs'),'binding must precede even the zero-cost CORS preflight');
const cli=spawnSync(process.execPath,[new URL('./check-v140-deployed-backend-binding.mjs',import.meta.url).pathname],{
 env:{PATH:process.env.PATH,ZAKARIA_STAGING_URL:website,ZAKARIA_STAGING_SUPABASE_URL:project+'/',ZAKARIA_STAGING_PUBLIC_KEY:publicKey}, encoding:'utf8',timeout:4000});
assert.equal(cli.status,2);assert.match(cli.stderr,/BLOCKED/);assert.doesNotMatch(cli.stderr,/sb_publishable|https:\/\//);
console.log(`v140 deployed React-to-Supabase binding contract: ${count}/${count} scenarios; ${count} mocked browser checks, no external traffic. Additional CI and CLI safeguards passed.`);
