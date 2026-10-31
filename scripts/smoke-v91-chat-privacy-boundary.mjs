/** Behavioral guard tests: shared browser+Edge privacy detection and history minimisation. */
import assert from 'node:assert/strict';
import { findChatPrivacyFlags, omitSensitiveChatHistory, CHAT_PRIVACY_BLOCK_REPLY } from '../supabase/functions/_shared/chat-privacy-guard.ts';
import { checkChatPrivacy } from '../src/features/chat/privacy-preflight.ts';
import { parseEdgeFunctionResponse } from '../src/zakaria-ai/provider/response-validation.ts';
import { generateLiveWithConfig } from '../src/zakaria-ai/provider/live.ts';
import { readFileSync } from 'node:fs';
let checks=0;
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};
const yes=(a,m)=>{assert.ok(a,m);checks++};
for(const [content,expected] of [
  ['Explain tawhid',[]],['How can I improve salah?',[]],['Can you explain password protection?',[]],
  ['What is an API key?',[]],['My email learner@example.org',['contact']],
  ['My number 07700 900123',['contact']],['My number +44 7700 900123',['contact']],
  ['My password: strong123',['credential']],['My api_key = really-secret-test',['credential']],
  ['My access token is abcdefghij',['credential']],[[ 'sk','-','abcdefghijklmnopqrstuvwxyz123456789' ].join(''),['credential']],
  [[ 'ghp','_','123456789012345678901234567890' ].join(''),['credential']],
  ['Card 4111 1111 1111 1111',['payment']],['Card 4111 1111 1111 1112',[]],
  ['Card 0000 0000 0000 0000',[]],['Quran 2:255',[]],['0740',[]],['',[]],
  ['Email learner@example.org and password: strong123',['credential','contact']],
]) {
  const flags = findChatPrivacyFlags(content);
  eq(flags,expected,`Edge classification: ${content.slice(0,20)}`);
  eq(checkChatPrivacy(content)?.flags ?? [],expected,`UI and server detection parity: ${content.slice(0,20)}`);
}
for (const nonText of [null,undefined,0,{},[],true]) eq(findChatPrivacyFlags(nonText),[],'Invalid input safe');
const history = [
  {role:'user',content:'Teach me about prayer'},
  {role:'assistant',content:'My email learner@example.org'},
  {role:'user',content:'My password: strong123'},
  {role:'assistant',content:'Remember kindness and mercy'},
  {role:'user',content:'My card number is 4111 1111 1111 1111'},
];
const omitted = omitSensitiveChatHistory(history);
eq(omitted.length,2,'Only clean prior history kept');
eq(omitted.map(x=>x.content),['Teach me about prayer','Remember kindness and mercy'],'Clean context order preserved');
eq(history.length,5,'Input array not mutated');
yes(!JSON.stringify(omitted).includes('learner@example.org'),'Email removed');
yes(!JSON.stringify(omitted).includes('strong123'),'Password removed');
yes(!JSON.stringify(omitted).includes('4111'),'Card removed');
yes(!CHAT_PRIVACY_BLOCK_REPLY.includes('learner@example.org'),'Block reply does not echo input');
yes(CHAT_PRIVACY_BLOCK_REPLY.includes("won't send"),'User informed that model never received content');
eq(parseEdgeFunctionResponse({mode:'privacy-blocked',content:CHAT_PRIVACY_BLOCK_REPLY})?.mode,'privacy-blocked','Frontend understands fixed privacy reply');
eq(parseEdgeFunctionResponse({mode:'privacy-blocked',content:'x',source:{sourceKind:'quran-translation'}})?.source,undefined,'No guessed source on fixed reply');
const live=readFileSync(new URL('../src/zakaria-ai/provider/live.ts',import.meta.url),'utf8');
yes(live.includes('data.mode === "privacy-blocked"'),'Fixed privacy reply is never mislabeled as generative');
// Execute the real frontend provider transport with a mock HTTP server. The
// history never leaves the browser when the shared recogniser flags it.
const previousFetch = globalThis.fetch;
try {
  globalThis.fetch = async (_, init) => {
    const outgoing = JSON.parse(init.body);
    eq(outgoing.message, 'How should I learn Salah?', 'Current safe question sent');
    eq(outgoing.history.map(x => x.content), ['Teach me about prayer','Remember kindness and mercy'], 'Provider omits sensitive saved history before HTTP');
    yes(!JSON.stringify(outgoing).includes('learner@example.org'), 'Private email not sent to Edge');
    yes(!JSON.stringify(outgoing).includes('strong123'), 'Private password not sent to Edge');
    return Response.json({content:'A beginner lesson',mode:'live'});
  };
  const result = await generateLiveWithConfig({
    message:'How should I learn Salah?',history,
  },'https://test.supabase.co','sb_publishable_testpublickey789',false);
  eq(result.content,'A beginner lesson','Normal learning reply still available');
} finally { globalThis.fetch = previousFetch; }

console.log(`v91 shared chat privacy boundary passed: ${checks}/${checks} checks`);
