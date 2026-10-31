import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createAbortDeadline } from '../src/features/chat/abort-deadline.ts';
let passed=0;
async function check(name,fn){await fn();passed++;console.log('PASS '+name);}
await check('already-aborted caller produces aborted deadline',()=>{
  const caller = new AbortController(); caller.abort();
  const deadline = createAbortDeadline(caller.signal,1000);
  try{assert.equal(deadline.signal.aborted,true);}finally{deadline.cleanup();}
});
await check('caller abort cancels an in-flight deadline',()=>{
  const caller = new AbortController();
  const deadline=createAbortDeadline(caller.signal,1000);
  try{assert.equal(deadline.signal.aborted,false);caller.abort();assert.equal(deadline.signal.aborted,true);}finally{deadline.cleanup();}
});
await check('deadline expires when caller does not abort',async()=>{
  const deadline=createAbortDeadline(undefined,25);
  try{await new Promise(resolve=>setTimeout(resolve,40));assert.equal(deadline.signal.aborted,true);}finally{deadline.cleanup();}
});
await check('cleanup detaches caller without aborting completed request',()=>{
  const caller = new AbortController();
  const deadline=createAbortDeadline(caller.signal,1000);
  deadline.cleanup();caller.abort();assert.equal(deadline.signal.aborted,false);
});
await check('negative and nonfinite timeouts rejected',()=>{
  for(const n of [0,-1,NaN,Infinity,120001,0.5])assert.throws(()=>createAbortDeadline(undefined,n));
});
const hook=await readFile(new URL('../src/features/chat/use-zakaria-chat.ts',import.meta.url),'utf8');
const provider=await readFile(new URL('../src/zakaria-ai/provider/live.ts',import.meta.url),'utf8');
await check('hook passes cancellation signal to live provider',()=>assert.match(hook,/signal: requestAbort\.signal/));
await check('stopping, clearing and replacing chat each abort prior request',()=>{
  assert.equal((hook.match(/activeAbortRef\.current\?\.abort\(\)/g)||[]).length,3);
  for(const [start,end] of [
    ["const stopResponse =", "const clearChat ="],
    ["const clearChat =", "const retryLastMessage ="],
    ["const replaceConversation =", "return { messages, isLoading"],
  ]) {
    const block=hook.slice(hook.indexOf(start),hook.indexOf(end));
    assert.ok(block.includes("activeAbortRef.current?.abort()"),start);
  }
});
await check('hook releases finished request controller',()=>assert.match(hook,/activeAbortRef\.current = null;\s*setIsLoading\(false\)/));
await check('provider binds deadline to caller abort signal',()=>assert.match(provider,/createAbortDeadline\(request\.signal, REQUEST_TIMEOUT_MS\)/));
await check('provider closes abort deadline after response consumption',()=>assert.match(provider,/finally \{\s*deadline\.cleanup\(\);/));
console.log(`Provider request cancellation checks: ${passed}/${passed} passed`);
