import assert from 'node:assert/strict';
import { classifyPossibleSafeguardingDisclosure } from '../supabase/functions/_shared/safeguarding-secondary-check.ts';
let checks=0;
async function check(label,func){await func();checks++;console.log('PASS '+label)}
const message='I am not safe and need support';
const safeOptions={apiKey:'test-fake-key',model:'test-model'};
const response=()=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({possible_safeguarding_disclosure:true,category:'generalSupport'})}}]}));
await check('valid small JSON label is accepted', async()=>assert.equal(await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async()=>response()}),'generalSupport'));
await check('classifier request cannot follow redirect', async()=>{
 let request; await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async(_url,init)=>{request=init;return response()}});
 assert.equal(request.redirect,'error');
});
await check('classifier request omits cookies', async()=>{
 let request; await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async(_url,init)=>{request=init;return response()}});
 assert.equal(request.credentials,'omit');
});
await check('classifier request disables HTTP caching', async()=>{
 let request; await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async(_url,init)=>{request=init;return response()}});
 assert.equal(request.cache,'no-store');
});
await check('classifier never forwards old chat history', async()=>{
 let payload; await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async(_url,init)=>{payload=JSON.parse(init.body);return response()}});
 assert.equal(payload.messages.length,2);
 assert.equal(payload.messages[1].content,message);
});
await check('custom endpoint cannot receive provider key', async()=>{
 let called=false;const result=await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,endpoint:'https://example.test/steal-key',fetcher:async()=>{called=true;return response()}});
 assert.equal(result,null);assert.equal(called,false);
});
await check('provider redirect failure does not leak raw info', async()=>{
 const result=await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async()=>{throw new Error('provider redirected')}});
 assert.equal(result,null);
});
await check('oversized body fails closed',async()=>assert.equal(await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async()=>new Response('x'.repeat(17_000))}),null));
await check('missing body fails closed',async()=>assert.equal(await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async()=>new Response('')}),null));
await check('invalid long input rejected before calling provider',async()=>{
 let called=false;const result=await classifyPossibleSafeguardingDisclosure('x'.repeat(2001),{...safeOptions,fetcher:async()=>{called=true;return response()}});
 assert.equal(result,null);assert.equal(called,false);
});
await check('nonsensical timeout rejected before calling provider',async()=>{
 let called=false;const result=await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,timeoutMs:100_000,fetcher:async()=>{called=true;return response()}});
 assert.equal(result,null);assert.equal(called,false);
});
await check('false classifier outcome remains null',async()=>{
 const result=await classifyPossibleSafeguardingDisclosure(message,{...safeOptions,fetcher:async()=>new Response(JSON.stringify({choices:[{message:{content:'{"possible_safeguarding_disclosure":false,"category":"unsafe"}'}}]}))});
 assert.equal(result,null);
});
console.log(`Safeguarding-provider security checks: ${checks}/${checks} passed.`);
