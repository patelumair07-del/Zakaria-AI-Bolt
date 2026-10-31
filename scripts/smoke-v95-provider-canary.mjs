/** v138 upgrade of original v95 mock checks: two-phase staging contract. */
import assert from 'node:assert/strict';
import { validateStagingProviderConfig, runLiveStagingCanary, OFF_TOPIC_CANARY, DEEN_CANARY } from './check-live-staging-provider.mjs';
let n = 0;
const test = async (name, cb) => { await cb(); n++; console.log('PASS', name); };
const validUrl = 'https://abcdefghijklmnopqrst.supabase.co/';
const publishable = 'sb_publishable_' + 'a'.repeat(30);
const key = 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from('{"role":"anon"}').toString('base64url') + '.fixture-signature';
const headers = { 'content-type': 'application/json', 'cache-control': 'no-store, max-age=0', 'x-content-type-options': 'nosniff' };
const response = (mode='live', customHeaders={}, status=200) => new Response(JSON.stringify({ mode, content: mode==='scope-blocked' ? "I'm here to help with Islam, the Deen, Islamic practice, and verified Zakaria Masjid/community information—not general worldly topics." : 'Wudu is ritual purification required before prayer.' }),{status,headers:{...headers,...customHeaders}});
const safeFetcher = (liveResponse=()=>response()) => async (_url, options) => {
  const {message}=JSON.parse(options.body);
  return message===OFF_TOPIC_CANARY ? response('scope-blocked') : liveResponse();
};
await test('valid project hostname and legacy anon JWT accepted',()=>assert.ok(validateStagingProviderConfig(validUrl,key)));
await test('publishable-only staging key refused before any request',async()=>{let count=0;await assert.rejects(runLiveStagingCanary(validUrl,publishable,()=>{count++;return response()}),/BLOCKED/);assert.equal(count,0)});
await test('public anon JWT accepted',()=>assert.ok(validateStagingProviderConfig(validUrl, 'eyJhbGciOiJub25lIn0.'+Buffer.from('{"role":"anon"}').toString('base64url')+'.sig')));
await test('service-role JWT rejected',()=>assert.equal(validateStagingProviderConfig(validUrl,'eyJhbGciOiJub25lIn0.'+Buffer.from('{"role":"service_role"}').toString('base64url')+'.sig'),null));
await test('secret key rejected',()=>assert.equal(validateStagingProviderConfig(validUrl,'sb_secret_'+'a'.repeat(32)),null));
await test('non-Supabase origin refused',()=>assert.equal(validateStagingProviderConfig('https://host.example/',key),null));
await test('local or insecure Supabase origin refused',()=>assert.equal(validateStagingProviderConfig('http://abcdefghijklmnopqrst.supabase.co/',key),null));
await test('credential-bearing URL refused',()=>assert.equal(validateStagingProviderConfig('https://user:pass@abcdefghijklmnopqrst.supabase.co/',key),null));
await test('path and query refused',()=>assert.equal(validateStagingProviderConfig(validUrl+'functions/v1/chat',key),null));
await test('missing configuration fails before any fetch',async()=>{let count=0;await assert.rejects(runLiveStagingCanary('',key,()=>{count++;return response()}),/BLOCKED/);assert.equal(count,0)});
await test('two-stage synthetic scope and live result accepted',async()=>assert.equal(await runLiveStagingCanary(validUrl,key,safeFetcher()),true));
await test('canary sends first a blocked worldly question then one benign Deen question and no history',async()=>{
  let count=0;
  await runLiveStagingCanary(validUrl,key,async(url,options)=>{
    count++; assert.equal(url,validUrl.slice(0,-1)+'/functions/v1/zakaria-ai-chat-staging');
    assert.deepEqual(JSON.parse(options.body),{message:count===1?OFF_TOPIC_CANARY:DEEN_CANARY,history:[]});
    assert.equal(options.redirect,'error');assert.equal(options.credentials,'omit');
    assert.equal(options.headers.apikey,key);assert.equal(options.headers.Authorization,'Bearer '+key);
    return count===1 ? response('scope-blocked') : response();
  });assert.equal(count,2);
});
await test('missing provider response rejected',async()=>assert.rejects(runLiveStagingCanary(validUrl,key,safeFetcher(()=>response('not-configured'))),/demo-only/));
await test('fixed safety response is not a live pass',async()=>assert.rejects(runLiveStagingCanary(validUrl,key,safeFetcher(()=>response('scope-blocked'))),/demo-only/));
await test('HTTP 503 fail-closed',async()=>assert.rejects(runLiveStagingCanary(validUrl,key,safeFetcher(()=>response('live',{},503))),/status/));
await test('missing no-store header fails',async()=>assert.rejects(runLiveStagingCanary(validUrl,key,safeFetcher(()=>response('live',{'cache-control':'public'}))),/headers/));
await test('HTML SPA fallback fails',async()=>assert.rejects(runLiveStagingCanary(validUrl,key,safeFetcher(()=>new Response('<html/>',{headers:{'content-type':'text/html'}}))),/headers/));
await test('malformed JSON fails',async()=>assert.rejects(runLiveStagingCanary(validUrl,key,safeFetcher(()=>new Response('{bad',{headers}))),/JSON/));
await test('empty answer fails',async()=>assert.rejects(runLiveStagingCanary(validUrl,key,safeFetcher(()=>new Response(JSON.stringify({mode:'live',content:'x'}),{headers}))),/invalid/));
console.log(`v95 staging live-provider canary checks passed: ${n}/${n} (mocked; no deployed provider contacted).`);
