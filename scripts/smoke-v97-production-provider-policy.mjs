/**
 * v97 actual provider/request-boundary regression: no scripted model answers
 * should appear in a production build if the live model isn't configured.
 * Harmless synthetic input only; no live network/model usage.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateWithSafeDemoFallback, mayUseScriptedDemoFallback, LIVE_PROVIDER_CONFIGURATION_ERROR } from '../src/features/chat/provider-mode-policy.ts';
import { generateLiveWithConfig, ProviderNotConfiguredError, ProviderUnavailableError } from '../src/zakaria-ai/provider/live.ts';

let checks=0;
const check=(name, fn) => { fn(); checks++; console.log(`PASS ${name}`); };
const asyncCheck=async(name, fn) => { await fn(); checks++; console.log(`PASS ${name}`); };
const request={ message: 'What is wudu?', history: [] };
const url='https://testing.supabase.co';
const key='sb_publishable_syntheticonly123';
const demoAnswer={ mode:'demo',content:'Prototype learning response' };
const liveAnswer={ mode:'live',content:'A live response from the mocked provider only.' };
let demoCalls=0;
let networkCalls=0;
let responseMode='not-configured';
const originalFetch=globalThis.fetch;
const demo=async()=>{ demoCalls++; return demoAnswer; };
const live=()=>generateLiveWithConfig(request,url,key,false);
try {
  globalThis.fetch=async(_endpoint,opts)=>{
    networkCalls++;
    assert.equal(opts.redirect,'error');
    assert.equal(opts.credentials,'omit');
    return Response.json({mode:responseMode,content:liveAnswer.content});
  };
  for(const invalid of [false,undefined,null,0,1,'true','false',{},[],NaN]){
    check(`production fallback flag denies ${String(invalid)}`,()=>assert.equal(mayUseScriptedDemoFallback(invalid),false));
  }
  check('only exact boolean development=true allows a fallback',()=>assert.equal(mayUseScriptedDemoFallback(true),true));
  check('production error is explicit and not an Islamic answer',()=>{
    assert.match(LIVE_PROVIDER_CONFIGURATION_ERROR,/No AI answer was generated/);
    assert.doesNotMatch(LIVE_PROVIDER_CONFIGURATION_ERROR,/Allah|hadith|Qur.an verse/i);
  });
  await asyncCheck('real Edge not-configured mode is fatal in production',async()=>{
    await assert.rejects(generateWithSafeDemoFallback(live,demo,false), e=>e instanceof ProviderUnavailableError && e.message===LIVE_PROVIDER_CONFIGURATION_ERROR);
  });
  check('production does not invoke scripted demo',()=>assert.equal(demoCalls,0));
  check('production checks live service once',()=>assert.equal(networkCalls,1));
  await asyncCheck('dev build can show clearly labelled prototype answer',async()=>{
    const value=await generateWithSafeDemoFallback(live,demo,true);
    assert.equal(value.mode,'demo'); assert.match(value.content,/Live AI is offline/);assert.match(value.content,/Prototype learning response/);
  });
  check('development demo invoked once',()=>assert.equal(demoCalls,1));
  await asyncCheck('live result is returned without fallback in production',async()=>{
    responseMode='live';const value=await generateWithSafeDemoFallback(live,demo,false);
    assert.deepEqual(value,liveAnswer);
  });
  check('normal live result never calls scripted demo',()=>assert.equal(demoCalls,1));
  await asyncCheck('fixed server safeguarding response is preserved, not replaced by prototype',async()=>{
    responseMode='safeguarding-review';const value=await generateWithSafeDemoFallback(live,demo,false);
    assert.equal(value.mode,'demo');assert.equal(value.content, liveAnswer.content);
  });
  await asyncCheck('fixed server privacy refusal is preserved, not replaced by prototype',async()=>{
    responseMode='privacy-blocked';const value=await generateWithSafeDemoFallback(live,demo,false);
    assert.equal(value.mode,'demo');assert.equal(value.content,liveAnswer.content);
  });
  await asyncCheck('transient errors cannot trigger scripted demo',async()=>{
    await assert.rejects(generateWithSafeDemoFallback(async()=>{throw new ProviderUnavailableError('Network offline');},demo,true),/Network offline/);
  });
  await asyncCheck('unexpected errors propagate untouched',async()=>{
    const original=new Error('unexpected');
    await assert.rejects(generateWithSafeDemoFallback(async()=>{throw original;},demo,true),e=>e===original);
  });
  await asyncCheck('aborted not-configured request does not invoke demo',async()=>{
    const ac=new AbortController();ac.abort();
    await assert.rejects(generateWithSafeDemoFallback(async()=>{throw new ProviderNotConfiguredError();},demo,true,ac.signal),e=>e?.name==='AbortError');
  });
  check('demo count still unchanged after errors and abort',()=>assert.equal(demoCalls,1));
  await asyncCheck('production refuses demo even if a demo action would itself claim live',async()=>{
    await assert.rejects(generateWithSafeDemoFallback(async()=>{throw new ProviderNotConfiguredError();},async()=>{demoCalls++;return liveAnswer;},false),ProviderUnavailableError);
    assert.equal(demoCalls,1);
  });
  const hook=readFileSync(new URL('../src/features/chat/use-zakaria-chat.ts',import.meta.url),'utf8');
  check('real chat hook calls tested safe-fallback function',()=>assert.match(hook,/result = await generateWithSafeDemoFallback\(/));
  check('real chat hook passes release-mode Boolean, not user-controlled value',()=>assert.match(hook,/import\.meta\.env\.DEV === true/));
  check('real chat hook passes actual abort signal to fallback policy',()=>assert.match(hook,/import\.meta\.env\.DEV === true,\s*requestAbort\.signal/));
  check('old unconditional scripted-demo fallback is removed from hook',()=>assert.doesNotMatch(hook,/result = await demoProvider\.generate/));
  check('no unconditional demo result can be returned in production hook',()=>assert.doesNotMatch(hook,/result\.content = `Live AI is offline/));
} finally {globalThis.fetch=originalFetch;}
console.log(`v97 production provider policy passed: ${checks}/${checks}`);
