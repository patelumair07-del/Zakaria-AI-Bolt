/** Behavioural HTTP tests of the real browser provider with mocked responses. */
import assert from 'node:assert/strict';
import { generateLiveWithConfig, ProviderNotConfiguredError, ProviderUnavailableError } from '../src/zakaria-ai/provider/live.ts';
const url='https://test.supabase.co';
const key='sb_publishable_testpublickey789';
const request={ message:'What is Salah?', history:[] };
const validBody={content:'Answer (subject to scholarly review)',mode:'live'};
const respond=(value=validBody,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
const realFetch=globalThis.fetch;
let passed=0;
async function check(name,fn){ try{await fn();passed++;console.log('PASS '+name);}finally{globalThis.fetch=realFetch;} }
await check('valid HTTPS + public key delivers a live-model response',async()=>{
  globalThis.fetch=async()=>respond();
  const value=await generateLiveWithConfig(request,url,key,false);
  assert.equal(value.mode,'live'); assert.equal(value.content,validBody.content);
});
await check('client request never includes cookies or redirect forwarding',async()=>{
  globalThis.fetch=async(endpoint,init)=>{
    assert.equal(endpoint,url+'/functions/v1/zakaria-ai-chat');
    assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');assert.equal(init.cache,'no-store');
    assert.equal(init.headers.apikey,key);assert.equal(init.headers.Authorization,undefined);
    assert.equal(JSON.parse(init.body).message,request.message);return respond();
  };
  await generateLiveWithConfig(request,url,key,false);
});
await check('unsafe HTTP endpoint is refused before network request',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return respond();};
  await assert.rejects(generateLiveWithConfig(request,'http://test.supabase.co',key,false),ProviderNotConfiguredError);
  assert.equal(calls,0);
});
await check('service-role or secret key rejected before network request',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return respond();};
  await assert.rejects(generateLiveWithConfig(request,url,'sb_secret_privateeeee',false),ProviderNotConfiguredError);
  assert.equal(calls,0);
});
await check('endpoint with embedded credentials refused before network request',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return respond();};
  await assert.rejects(generateLiveWithConfig(request,'https://attacker:test@test.supabase.co',key,false),ProviderNotConfiguredError);
  assert.equal(calls,0);
});
await check('transient rate limit uses fixed non-leaking error',async()=>{
  globalThis.fetch=async()=>new Response('sensitive_server_detail',{status:429});
  await assert.rejects(generateLiveWithConfig(request,url,key,false),error=>error instanceof ProviderUnavailableError && /Too many/.test(error.message) && !/sensitive_server_detail/.test(error.message));
});
await check('Quran retrieval failure does not fabricate a quoted ayah',async()=>{
  globalThis.fetch=async()=>new Response('source unavailable',{status:424});
  await assert.rejects(generateLiveWithConfig(request,url,key,false),error=>error instanceof ProviderUnavailableError && /won.t guess/.test(error.message));
});
await check('not-configured backend triggers explicit fallback pathway',async()=>{
  globalThis.fetch=async()=>respond({mode:'not-configured',content:'Not configured'});
  await assert.rejects(generateLiveWithConfig(request,url,key,false),ProviderNotConfiguredError);
});
await check('fixed out-of-scope response is not labeled as AI-generated',async()=>{
  globalThis.fetch=async()=>respond({mode:'scope-blocked',content:'Deen topics only'});
  assert.equal((await generateLiveWithConfig(request,url,key,false)).mode,'demo');
});
await check('malformed response JSON is refused, not rendered',async()=>{
  globalThis.fetch=async()=>new Response('{not json',{status:200});
  await assert.rejects(generateLiveWithConfig(request,url,key,false),/invalid response/);
});
await check('a 96KB+ response cannot bypass read size cap',async()=>{
  globalThis.fetch=async()=>respond({mode:'live',content:'x'.repeat(100000)});
  await assert.rejects(generateLiveWithConfig(request,url,key,false),/invalid response/);
});
await check('forged source metadata is dropped but valid response remains visible',async()=>{
  globalThis.fetch=async()=>respond({...validBody,source:{reference:'Surah 2:255',sourceUrl:'https://evil.example/2:255'}});
  const value=await generateLiveWithConfig(request,url,key,false);
  assert.equal(value.content,validBody.content); assert.equal(value.source,undefined);
});
await check('request history is capped to 20 message objects',async()=>{
  globalThis.fetch=async(_,init)=>{assert.equal(JSON.parse(init.body).history.length,20);return respond();};
  const history=Array.from({length:35},(_,i)=>({id:'m'+i,role:'user',content:'Question '+i,status:'live',timestamp:i}));
  await generateLiveWithConfig({...request,history},url,key,false);
});
await check('caller abort ends the pending fetch and returns a safe error',async()=>{
  const controller=new AbortController();
  globalThis.fetch=(_,init)=>new Promise((resolve,reject)=>{
    init.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});
  });
  const pending=generateLiveWithConfig({...request,signal:controller.signal},url,key,false);
  controller.abort();
  await assert.rejects(pending,ProviderUnavailableError);
});
await check('network errors do not reveal browser internals to the user',async()=>{
  globalThis.fetch=async()=>{throw new Error('internal specific proxy credentials');};
  await assert.rejects(generateLiveWithConfig(request,url,key,false),error=>error instanceof ProviderUnavailableError && !error.message.includes('proxy credentials'));
});
console.log(`Live-provider mocked network tests: ${passed}/${passed} passed; no deployed Supabase invoked.`);
