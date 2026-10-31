import assert from 'node:assert/strict';
import { validateWebOrigin, runStagingCorsCanary } from './check-staging-chat-cors.mjs';
let count=0;
const run=async(name,fn)=>{await fn();count++;console.log('PASS',name)};
const url='https://abcdefghijklmnopqrst.supabase.co';
const key='sb_publishable_'+'a'.repeat(30);
const site='https://staging.zakaria.example';
const success=(origin,status=204)=>new Response(null,{status,headers:origin?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type, authorization, apikey','Vary':'Origin'}:{'Vary':'Origin'}});
await run('valid web origin',()=>assert.equal(validateWebOrigin(site),site));
await run('trailing slash accepted for staging root',()=>assert.equal(validateWebOrigin(site+'/'),site));
for(const invalid of ['http://staging.zakaria.example',site+'/chat',site+'?q=x',site+'#hash','https://user:pass@staging.zakaria.example','null','']) {
  await run('invalid site rejected '+invalid,()=>assert.equal(validateWebOrigin(invalid),null));
}
await run('no provider request in valid CORS check',async()=>{
  let checks=0;
  await runStagingCorsCanary(site,url,key,async(endpoint,opts)=>{
    checks++;
    assert.equal(endpoint,url+'/functions/v1/zakaria-ai-chat-staging');
    assert.equal(opts.method,'OPTIONS');
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.cache,'no-store');
    assert.equal(opts.body,undefined);
    assert.equal(opts.headers.Origin,checks===1?site:'https://untrusted-chat-origin.invalid');
    assert.equal(opts.headers['Access-Control-Request-Method'],'POST');
    assert.equal(opts.headers['Access-Control-Request-Headers'],'content-type,authorization,apikey');
    assert.equal('Authorization' in opts.headers,false);
    assert.equal('apikey' in opts.headers,false);
    assert.equal('Cookie' in opts.headers,false);
    return opts.headers.Origin===site?success(site):success(null,403);
  });
  assert.equal(checks,2);
});
await run('missing configuration fails with zero fetches',async()=>{let n=0;await assert.rejects(runStagingCorsCanary(site,'',key,()=>{n++}),/BLOCKED/);assert.equal(n,0)});
await run('wildcard allow-origin fails',()=>assert.rejects(runStagingCorsCanary(site,url,key,async()=>success('*')),/FAIL/));
await run('wrong allowed origin fails',()=>assert.rejects(runStagingCorsCanary(site,url,key,async()=>success('https://wrong.example')),/FAIL/));
await run('missing vary Origin or required CORS header fails',async()=>{
  await assert.rejects(runStagingCorsCanary(site,url,key,async()=>new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'content-type,authorization,apikey'}})),/FAIL/);
  await assert.rejects(runStagingCorsCanary(site,url,key,async()=>new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'POST','Vary':'Origin'}})),/FAIL/);
  await assert.rejects(runStagingCorsCanary(site,url,key,async()=>new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'content-type,apikey','Vary':'Origin'}})),/FAIL/);
});
await run('missing POST method fails',()=>assert.rejects(runStagingCorsCanary(site,url,key,async()=>new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':site,'Vary':'Origin'}})),/FAIL/));
await run('untrusted origin returned 200 fails',()=>assert.rejects(runStagingCorsCanary(site,url,key,async(_,opts)=>success(opts.headers.Origin===site?site:null,204)),/FAIL/));
await run('untrusted origin reflected at 403 fails',()=>assert.rejects(runStagingCorsCanary(site,url,key,async(_,opts)=>success(opts.headers.Origin,opts.headers.Origin===site?204:403)),/FAIL/));
console.log(`v98 staging CORS canary: ${count}/${count} mocked preflight checks passed; no actual deployment contacted.`);
