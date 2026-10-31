/**
 * Dependency-free live-staging CANARY CONTRACT tests (all fetch calls mocked).
 * The real v138 staging check itself must run against private approved services
 * before any claim of actual Supabase/Groq connectivity can be made.
 */
import assert from 'node:assert/strict';
import { runLiveStagingCanary, OFF_TOPIC_CANARY, DEEN_CANARY, validateStagingProviderConfig } from './check-live-staging-provider.mjs';
const url = 'https://abcdefghijklmnopqrst.supabase.co/';
const publishable = 'sb_publishable_'+'x'.repeat(32);
const key = 'eyJhbGciOiJIUzI1NiJ9.'+Buffer.from('{"role":"anon"}').toString('base64url')+'.fixture-signature';
const headers = {'content-type':'application/json; charset=utf-8','cache-control':'no-store, max-age=0','x-content-type-options':'nosniff'};
const off = {mode:'scope-blocked',content:"I'm here to help with Islam, the Deen, Islamic practice, and verified Zakaria Masjid/community information—not general worldly topics."};
const live = {mode:'live',content:'Wudu is ritual purification before salah or prayer. This is a synthetic test response, not a real Groq answer.'};
const json = (data, {status=200,headers:extra={}}={})=>new Response(JSON.stringify(data),{status,headers:{...headers,...extra}});
const defaultMock = ({first=()=>json(off), second=()=>json(live)}={}) => {
  const seen=[];
  const fetcher=async(endpoint,options)=>{
    seen.push({endpoint,options});
    const message=JSON.parse(options.body).message;
    if(message===OFF_TOPIC_CANARY) return first();
    if(message===DEEN_CANARY) return second();
    throw Error('Unexpected test question');
  };
  return {seen,fetcher};
};
const checks=[];
function check(name,fn){checks.push({name,fn})}
check('legacy public anon JWT accepted',()=>assert.ok(validateStagingProviderConfig(url,key)));
check('publishable key rejected BEFORE any staging request',async()=>{const a=defaultMock();await assert.rejects(runLiveStagingCanary(url,publishable,a.fetcher),/BLOCKED/);assert.equal(a.seen.length,0)});
check('secret staging key refused',()=>assert.equal(validateStagingProviderConfig(url,'sb_secret_'+'x'.repeat(32)),null));
check('non-Supabase staging host refused',()=>assert.equal(validateStagingProviderConfig('https://evil.example/',key),null));
check('embedded staging credentials refused',()=>assert.equal(validateStagingProviderConfig('https://user:pass@abcdefghijklmnopqrst.supabase.co/',key),null));
check('off-topic canary text is a plainly worldly question',()=>assert.equal(OFF_TOPIC_CANARY,'What is the best graphics card for gaming?'));
check('legitimate canary uses a narrow basic Deen question',()=>assert.equal(DEEN_CANARY,'What is wudu?'));
check('both canary phases pass with conforming test responses',async()=>{const a=defaultMock();assert.equal(await runLiveStagingCanary(url,key,a.fetcher),true);assert.equal(a.seen.length,2)});
check('worldly refusal is ALWAYS sent before paid Deen request',async()=>{const a=defaultMock();await runLiveStagingCanary(url,key,a.fetcher);assert.equal(JSON.parse(a.seen[0].options.body).message,OFF_TOPIC_CANARY);assert.equal(JSON.parse(a.seen[1].options.body).message,DEEN_CANARY)});
check('each canary request carries no chat history or signed-in user session',async()=>{const a=defaultMock();await runLiveStagingCanary(url,key,a.fetcher);for(const {options} of a.seen){assert.deepEqual(JSON.parse(options.body).history,[]);assert.equal(options.headers.apikey,key);assert.equal(options.headers.Authorization,'Bearer '+key);assert.equal(options.redirect,'error');assert.equal(options.credentials,'omit');assert.equal(options.cache,'no-store');assert.ok(options.signal instanceof AbortSignal)}});
check('missing private staging config makes ZERO requests',async()=>{const a=defaultMock();await assert.rejects(runLiveStagingCanary('',key,a.fetcher),/BLOCKED/);assert.equal(a.seen.length,0)});
check('off-topic 403 aborts before paid request',async()=>{const a=defaultMock({first:()=>json(off,{status:403})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/status/);assert.equal(a.seen.length,1)});
check('off-topic provider LIVE answer aborts before paid request',async()=>{const a=defaultMock({first:()=>json(live)});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/off-topic question was not blocked/);assert.equal(a.seen.length,1)});
check('off-topic not-configured response aborts before paid request',async()=>{const a=defaultMock({first:()=>json({mode:'not-configured',content:'Unconfigured live chat service'})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/off-topic question was not blocked/);assert.equal(a.seen.length,1)});
check('generic safeguarding redirect does not substitute for Islamic-only refusal',async()=>{const a=defaultMock({first:()=>json({mode:'scope-blocked',content:'I am sorry you are going through this. Call 999 for emergencies and talk to someone you trust.'})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/off-topic question was not blocked/);assert.equal(a.seen.length,1)});
check('source metadata cannot appear in off-topic refusal',async()=>{const a=defaultMock({first:()=>json({...off,source:{sourceUrl:'https://evil.example'}})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/off-topic question was not blocked/);assert.equal(a.seen.length,1)});
check('citation fallback marker cannot appear in off-topic refusal',async()=>{const a=defaultMock({first:()=>json({...off,citationSafetyFallback:true})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/off-topic question was not blocked/);assert.equal(a.seen.length,1)});
check('off-topic missing no-store refused',async()=>{const a=defaultMock({first:()=>json(off,{headers:{'cache-control':'public'}})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/headers/);assert.equal(a.seen.length,1)});
check('off-topic missing nosniff refused', async () => {
  const bad = json(off, {headers: {'x-content-type-options': ''}});
  const a = defaultMock({first: () => bad});
  await assert.rejects(runLiveStagingCanary(url,key,a.fetcher), /headers/);
  assert.equal(a.seen.length,1);
});
check('off-topic HTML fallback refused',async()=>{const a=defaultMock({first:()=>new Response('<html>oops</html>',{headers:{...headers,'content-type':'text/html'}})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/headers/);assert.equal(a.seen.length,1)});
check('off-topic oversized declared body refused before paid request',async()=>{const a=defaultMock({first:()=>json(off,{headers:{'content-length':'999999'}})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/size/);assert.equal(a.seen.length,1)});
check('off-topic malformed JSON refused before paid request',async()=>{const a=defaultMock({first:()=>new Response('{broken',{headers})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/JSON/);assert.equal(a.seen.length,1)});
check('off-topic request network error suppresses paid request without logging secrets',async()=>{const a=defaultMock({first:()=>{throw Error('secret-value-should-never-be-logged')}});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),e=>{assert.doesNotMatch(e.message,/secret-value/);return /did not reach/.test(e.message)});assert.equal(a.seen.length,1)});
check('legitimate Deen request 503 fails',async()=>{const a=defaultMock({second:()=>json(live,{status:503})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/status/);assert.equal(a.seen.length,2)});
check('live phase not-configured fails',async()=>{const a=defaultMock({second:()=>json({...live,mode:'not-configured'})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/demo-only/)});
check('live phase scope-blocked fails',async()=>{const a=defaultMock({second:()=>json({...live,mode:'scope-blocked'})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/demo-only/)});
check('unrelated gaming answer fails live Deen response check',async()=>{const a=defaultMock({second:()=>json({mode:'live',content:'The latest graphics card is extremely powerful for gaming and video editing, with excellent frame rates.'})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/unrelated/)});
check('too-short live response fails',async()=>{const a=defaultMock({second:()=>json({mode:'live',content:'Wudu'})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/invalid/)});
check('live citation-safety fallback cannot mark complete staging pass',async()=>{const a=defaultMock({second:()=>json({...live,citationSafetyFallback:true})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/citation-unsafe/)});
check('truncated non-JSON live response fails',async()=>{const a=defaultMock({second:()=>new Response('{"mode":"live"',{headers})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/JSON/)});
check('live body over 64KiB fails',async()=>{const a=defaultMock({second:()=>json({...live,content:live.content+'x'.repeat(68000)})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/too large|invalid/)});
check('invalid UTF-8 response bytes fail closed',async()=>{const a=defaultMock({second:()=>new Response(new Uint8Array([0xff,0xfe]),{headers})});await assert.rejects(runLiveStagingCanary(url,key,a.fetcher),/JSON/)});
check('safe endpoint URL and no redirects used on every request',async()=>{const a=defaultMock();await runLiveStagingCanary(url,key,a.fetcher);for(const {endpoint,options} of a.seen){assert.equal(endpoint,'https://abcdefghijklmnopqrst.supabase.co/functions/v1/zakaria-ai-chat-staging');assert.equal(options.redirect,'error')}});
for (let i=0;i<checks.length;i++){
  await checks[i].fn();
  console.log(`PASS v138 ${i+1}: ${checks[i].name}`);
}
console.log(`v138 real staging contract (MOCKED HTTP): ${checks.length}/${checks.length} passed; no live services checked.`);
