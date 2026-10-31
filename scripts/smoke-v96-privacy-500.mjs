/** 500 distinct synthetic privacy scenarios, including mocked HTTP suppression. */
import assert from 'node:assert/strict';
import { FIXTURES } from './privacy-v96-fixtures.mjs';
import { findChatPrivacyFlags, omitSensitiveChatHistory, CHAT_PRIVACY_BLOCK_REPLY } from '../supabase/functions/_shared/chat-privacy-guard.ts';
import { checkChatPrivacy } from '../src/features/chat/privacy-preflight.ts';
import { generateLiveWithConfig } from '../src/zakaria-ai/provider/live.ts';
let seedChecks=0;
let fetches=0;
const previousFetch=globalThis.fetch;
try {
  globalThis.fetch=async(_url, options)=>{
    fetches++;
    const body=JSON.parse(options.body);
    assert.ok(Array.isArray(body.history));
    assert.deepEqual(body.history,[],'never replay recognised private history');
    assert.equal(findChatPrivacyFlags(body.message).length,0,'transmitted message must be clean');
    return Response.json({mode:'live',content:'A fixed synthetic model response.'});
  };
  for(const sample of FIXTURES){
    assert.deepEqual(findChatPrivacyFlags(sample.text),sample.flags, sample.id);
    assert.equal(Boolean(checkChatPrivacy(sample.text)),sample.flags.length>0,`frontend/server recogniser parity ${sample.id}`);
    const before=fetches;
    const result=await generateLiveWithConfig({message:sample.text,history:[{role:'user',content:'test@example.org'}]}, 'https://testing.supabase.co','sb_publishable_fake12345',false);
    if(sample.flags.length){
      assert.equal(fetches,before,`recognised private payload blocked before network: ${sample.id}`);
      assert.equal(result.content, CHAT_PRIVACY_BLOCK_REPLY);
      assert.equal(result.mode,'demo');
      assert.equal(omitSensitiveChatHistory([{content:sample.text}]).length,0);
    } else {
      assert.equal(fetches,before+1,`benign question may use provider ${sample.id}`);
      assert.equal(result.mode,'live');
      assert.equal(omitSensitiveChatHistory([{content:sample.text}]).length,1);
    }
    seedChecks++;
  }
} finally {globalThis.fetch=previousFetch;}
assert.equal(seedChecks,500);
assert.equal(fetches,100);
console.log(`PASS ${seedChecks}/500 synthetic privacy scenarios; ${fetches} benign mock requests and 400 private messages suppressed before network.`);
console.log('Scope: 500 distinct synthetic seed scenarios; each checks recogniser parity, history filtering, and mocked browser transport. No real user data or live API requests.');
