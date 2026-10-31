/**
 * v148: mocked only. No outbound network, database, Supabase or Groq calls.
 * The provider-disabled staging deployment still requires an actual operator
 * origin/JWT configuration before ANY real scope probe can run.
 */
import assert from 'node:assert/strict';
import {
  runStagingScopeReadinessProbe, validateStagingScopeProbeConfig, FIXED_OFF_TOPIC_MESSAGE,
} from './check-v148-staging-scope-readiness.mjs';

const project = 'abcdefghijklmnopqrst';
const url = 'https://' + project + '.supabase.co/';
const allowedOrigin = 'https://private-staging.example.org';
const anon = [
  Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url'),
  Buffer.from('{"role":"anon"}').toString('base64url'),
  'mock-signature-only',
].join('.');
const options = { url, key: anon, expectedProjectRef: project, allowedOrigin, approved: '1', scopeApproved:'1' };
const headers = {
  'access-control-allow-origin': allowedOrigin,
  vary: 'Origin',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
  'content-type': 'application/json',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};
const refused = {
  content: "I'm here to help with Islam, the Deen, Islamic practice, and verified Zakaria Masjid/community information—not general worldly topics.",
  mode: 'scope-blocked',
};
function mock({ statuses = [204,405,200], postBody = refused, postHeaders = headers, preflightHeaders = headers } = {}) {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, init });
    const i = calls.length - 1;
    if (i === 0) return new Response(null,{status:statuses[0],headers:preflightHeaders});
    if (i === 1) return new Response('{"error":"Method not allowed"}',{status:statuses[1],headers});
    return new Response(JSON.stringify(postBody), {status:statuses[2],headers:postHeaders});
  };
  return { calls, fetcher };
}
const checks=[];
const check=(name,fn)=>checks.push({name,fn});
check('both independent approvals mandatory before any network',async()=>{
  const m=mock();
  for (const patch of [{approved:'0'},{scopeApproved:undefined},{scopeApproved:'false'}]){
    await assert.rejects(runStagingScopeReadinessProbe({...options,...patch},m.fetcher),/BLOCKED/);
  }
  assert.equal(m.calls.length,0);
});
check('validator accepts exact public legacy anon JWT only',()=>{
  assert.ok(validateStagingScopeProbeConfig(options));
  assert.equal(validateStagingScopeProbeConfig({...options,scopeApproved:undefined}),null);
});
check('service role, sb_secret, publishable and bad host reject offline', async()=>{
  const m=mock();
  const service=[anon.split('.')[0],Buffer.from('{"role":"service_role"}').toString('base64url'),"x"].join('.');
  for(const patch of [
    {key:service},{key:'sb_secret_'+'s'.repeat(35)},{key:'sb_publishable_'+'a'.repeat(40)},{url:'https://attacker.example/'},
  ]) {
    await assert.rejects(runStagingScopeReadinessProbe({...options,...patch},m.fetcher),/BLOCKED/);
  }
  assert.equal(m.calls.length,0);
});
check('OPTIONS and GET precede any POST',async()=>{
  const m=mock();await runStagingScopeReadinessProbe(options,m.fetcher);
  assert.deepEqual(m.calls.map(c=>c.init.method),['OPTIONS','GET','POST']);
});
check('only fixed non-Islamic text, no user history or arbitrary prompts sent',async()=>{
  const m=mock();await runStagingScopeReadinessProbe(options,m.fetcher);
  assert.equal('body' in m.calls[0].init,false);
  assert.equal('body' in m.calls[1].init,false);
  const body=JSON.parse(m.calls[2].init.body);
  assert.deepEqual(body,{message:FIXED_OFF_TOPIC_MESSAGE,history:[]});
  assert.match(body.message,/graphics card/);
});
check('staging slug only; no production endpoint or external host',async()=>{
  const m=mock();await runStagingScopeReadinessProbe(options,m.fetcher);
  assert.ok(m.calls.every(c=>c.url===url.slice(0,-1)+'/functions/v1/zakaria-ai-chat-staging'));
});
check('CORS preflight mimics browser: Origin but no JWT or key',async()=>{
  const m=mock();await runStagingScopeReadinessProbe(options,m.fetcher);
  const h=m.calls[0].init.headers;
  assert.equal(h.Origin,allowedOrigin);
  assert.equal('Authorization' in h,false);
  assert.equal('apikey' in h,false);
});
check('GET and fixed POST use public anon JWT; no redirects and no caching',async()=>{
  const m=mock();await runStagingScopeReadinessProbe(options,m.fetcher);
  for(const {init} of m.calls.slice(1)){
    assert.equal(init.headers.apikey,anon);
    assert.equal(init.headers.Authorization,'Bearer '+anon);
    assert.equal(init.credentials,'omit');
    assert.equal(init.redirect,'error');
    assert.equal(init.cache,'no-store');
  }
});
check('healthy scope response is *not* treated as proof of Groq',async()=>{
  const result=await runStagingScopeReadinessProbe(options,mock().fetcher);
  assert.deepEqual(result,{jwtCors:'verified',deterministicIslamicOnlyGate:'verified',requestProtection:'one-request-accepted',providerResponses:0,paidGroq:'not-tested',readiness:'scope-only'});
});
check('gateway OPTIONS failure prevents subsequent calls',async()=>{
  const m=mock({statuses:[401,405,200]});
  await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/401 authentication/);
  assert.equal(m.calls.length,1);
});
check('gateway GET auth failure prevents fixed POST',async()=>{
  const m=mock({statuses:[204,401,200]});
  await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/GET did not reach/);
  assert.equal(m.calls.length,2);
});
check('unavailable rate protection 503 has actionable diagnosis',async()=>{
  const m=mock({statuses:[204,405,503]});
  await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/trusted proxy IP headers and database rate-limit RPC/);
  assert.equal(m.calls.length,3);
});
check('rate-limited 429 is not hidden and no retry occurs',async()=>{
  const m=mock({statuses:[204,405,429]});
  await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/Do not disable the protection/);
  assert.equal(m.calls.length,3);
});
check('unexpected POST status is never a false pass',async()=>{
  for(const status of [201,401,403,404,424,500]){
    const m=mock({statuses:[204,405,status]});
    await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/unexpected status/);
    assert.equal(m.calls.length,3);
  }
});
check('worldly response or unconfigured-provider response is never treated as a block',async()=>{
  for(const postBody of [
    {content:'Here are the best graphics cards you can buy.',mode:'live'},
    {content:'Live AI is not configured yet',mode:'not-configured'},
    {content:refused.content,mode:'live'},
    {content:refused.content,mode:'scope-blocked',source:{id:1}},
    {content:refused.content,mode:'scope-blocked',citationSafetyFallback:true},
  ]) {
    const m=mock({postBody});
    await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/not deterministically blocked/);
  }
});
check('unsafe POST CORS and cache policies cannot fake readiness',async()=>{
  for(const postHeaders of [
    {...headers,'access-control-allow-origin':'*'},
    {...headers,vary:'Accept'},
    {...headers,'cache-control':'max-age=600'},
    {...headers,'x-content-type-options':'none'},
    {...headers,'content-type':'text/html'},
  ]) {
    await assert.rejects(runStagingScopeReadinessProbe(options,mock({postHeaders}).fetcher),/unsafe browser or content headers/);
  }
});
check('unparseable or malformed JSON fails cleanly without echoing content',async()=>{
  for(const postBody of ['invalid',{mode:'scope-blocked'},[],null]){
    const m=mock({postBody});
    await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/not deterministically blocked|not valid bounded JSON/);
  }
});
check('declared oversized body is refused before parsing',async()=>{
  const m=mock({postHeaders:{...headers,'content-length':'9000'}});
  await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/safe size limit/);
});
check('actual overlarge body is refused without hanging',async()=>{
  const m=mock({postBody:{...refused,content:'A'.repeat(6000)}});
  await assert.rejects(runStagingScopeReadinessProbe(options,m.fetcher),/safe size limit/);
});
check('fetch failure does not leak raw JWT or endpoint to logs',async()=>{
  const m=mock();
  const fetcher=async (url,init)=>{
    if(init.method==='POST') throw new Error('token '+anon+' endpoint '+url);
    return m.fetcher(url,init);
  };
  await assert.rejects(runStagingScopeReadinessProbe(options,fetcher),error=>{
    assert.doesNotMatch(error.message,/mock-signature-only|abcdefghijklmnopqrst|\.supabase/);
    return /no retry was attempted/.test(error.message);
  });
});
check('no extra POST calls on successful or failed scope probes',async()=>{
  const m=mock();await runStagingScopeReadinessProbe(options,m.fetcher);
  assert.equal(m.calls.filter(c=>c.init.method==='POST').length,1);
  const fail=mock({statuses:[204,405,503]});
  await assert.rejects(runStagingScopeReadinessProbe(options,fail.fetcher));
  assert.equal(fail.calls.filter(c=>c.init.method==='POST').length,1);
});
let passed=0;
for(const {name,fn} of checks){
  await fn();
  console.log('PASS v148 '+(++passed)+': '+name);
}
console.log('v148 staging scope mocked checks: '+passed+'/'+checks.length+' passed; no network or Groq calls.');
