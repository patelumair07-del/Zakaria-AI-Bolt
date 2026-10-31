/** v92: flagged current chat must never leave the browser, even via direct provider calls. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateLiveWithConfig } from '../src/zakaria-ai/provider/live.ts';
import { CHAT_PRIVACY_BLOCK_REPLY } from '../supabase/functions/_shared/chat-privacy-guard.ts';
import { checkChatPrivacy } from '../src/features/chat/privacy-preflight.ts';
let count = 0;
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); count++; };
const truth = (condition, label) => { assert.ok(condition, label); count++; };
const providerCall = (message, history=[]) => generateLiveWithConfig({ message, history }, 'https://testing.supabase.co', 'sb_publishable_testpublickey789', false);
const oldFetch = globalThis.fetch;
let outgoingRequests = 0;
try {
  globalThis.fetch = async (_url, opts) => {
    outgoingRequests++;
    const body = JSON.parse(opts.body);
    // Tests with clean input must still work; bad input must never hit this function.
    equal(body.message, 'How can I learn the five pillars?', 'Unflagged message sent as written');
    equal(body.history, [{role:'user',content:'Tell me about fasting'}], 'Flagged saved history omitted before transmission');
    return Response.json({ mode:'live',content:'Learning response without invented citations.' });
  };
  const sensitiveSamples = [
    'My password: synthetic123',
    'My email is learner@example.net',
    'Call +44 7700 900321',
    'My card 4111 1111 1111 1111',
    'API key = only-for-test',
  ];
  for (const value of sensitiveSamples) {
    truth(checkChatPrivacy(value) !== null, 'UI recognises test private text');
    const result = await providerCall(value);
    equal(result.mode,'demo','Provider returns fixed non-model answer');
    equal(result.content,CHAT_PRIVACY_BLOCK_REPLY,'Provider refuses without returning private text');
    equal(outgoingRequests,0,'Zero requests made for recognised private input');
  }
  const result = await providerCall('How can I learn the five pillars?', [
    {role:'user',content:'Tell me about fasting'},
    {role:'user',content:'My email is learner@example.net'},
  ]);
  equal(result.mode,'live','Legitimate Deen question still reaches configured provider');
  equal(outgoingRequests,1,'Only clean current message reaches the network');
  // A privacy refusal should also work when the provider is unconfigured. No
  // attempt to read a URL or build a fetch request should occur.
  const absentConfigResult = await generateLiveWithConfig({ message:'My password: synthetic123' }, null, null, false);
  equal(absentConfigResult.content,CHAT_PRIVACY_BLOCK_REPLY,'Browser privacy gate runs before provider configuration');
  equal(outgoingRequests,1,'No attempted request during unconfigured private-message refusal');
} finally { globalThis.fetch = oldFetch; }
const hook = readFileSync(new URL('../src/features/chat/use-zakaria-chat.ts',import.meta.url),'utf8');
const ui = readFileSync(new URL('../src/components/ChatSection.tsx',import.meta.url),'utf8');
const notice = readFileSync(new URL('../src/components/PrivacyNotice.tsx',import.meta.url),'utf8');
const server = readFileSync(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url),'utf8');
const hookGuard = hook.indexOf('scope.reason !== "safety" && findChatPrivacyFlags(trimmed).length > 0');
truth(hookGuard > -1,'Hook separately blocks direct/programmatic submits');
truth(hookGuard < hook.indexOf('const providerHistory = selectSharedChatHistory('),'Hook prevents provider-history creation for flagged input');
truth(hookGuard < hook.indexOf('createUserMessage(trimmed)'), 'Hook rejects private content before adding it to transcript');
truth(hook.includes('createAssistantMessage(CHAT_PRIVACY_BLOCK_REPLY, "demo")'), 'Privacy response is a fixed non-model answer');
truth(hook.includes('hidePrivateSafetyInput ? [] : [createUserMessage(trimmed)]'), 'Private safeguarding message text is not echoed into chat history');
truth(!ui.includes('Send anyway'), 'Interface has no privacy bypass button');
truth(ui.includes('Review and edit question'), 'Interface offers a safe editing path');
truth(ui.includes('checkChatPrivacy(input)'), 'Interface preflight uses shared privacy check');
truth(notice.includes('refused in the browser before submission'), 'Privacy notice reflects normal browser behavior');
truth(notice.includes('bypasses the browser safeguards'), 'Notice acknowledges direct server requests still reach server');
truth(server.indexOf('findChatPrivacyFlags(message).length') > -1, 'Server still refuses direct private submissions');
truth(server.indexOf('findChatPrivacyFlags(message).length') < server.indexOf('classifyPossibleSafeguardingDisclosure(message'), 'Server blocks before optional AI safety classifier');
console.log(`v92 no-network private-message checks passed: ${count}/${count}`);
