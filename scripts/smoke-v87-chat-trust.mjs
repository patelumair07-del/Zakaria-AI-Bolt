/** Behavioral tests: edge response flags, provenance and local-only pre-send redaction cues. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkChatPrivacy } from '../src/features/chat/privacy-preflight.ts';
import { describeAnswerEvidence } from '../src/features/chat/answer-evidence.ts';
import { parseEdgeFunctionResponse } from '../src/zakaria-ai/provider/response-validation.ts';
import { sanitizeSavedMessages } from '../src/features/saved-conversations-api.ts';

let checks = 0;
function eq(actual, expected, note) { assert.deepEqual(actual, expected, note); checks++; }
function yes(value, note) { assert.ok(value, note); checks++; }
function no(value, note) { assert.ok(!value, note); checks++; }
const msg = (status='live', source, citationSafetyFallback=false) => ({ id:'a', role:'assistant', status, timestamp:1730000000000, content:'General answer', ...(source ? {source} : {}), ...(citationSafetyFallback ? { citationSafetyFallback } : {}) });
const quran = {reference:'Al-Fatihah 1:1',sourceUrl:'https://api.alquran.cloud/v1/ayah/1:1/en.sahih',sourceKind:'quran-translation',language:'English',retrievalProvider:'alquran.cloud',verificationScope:'retrieval-only',translation:'Saheeh International'};
const hadith = {reference:'Sahih Muslim 1',sourceUrl:'https://sunnah.com/muslim:1',sourceKind:'hadith',retrievalProvider:'sunnah.com',verificationScope:'retrieval-only'};

eq(describeAnswerEvidence({ ...msg(), role:'user' }), null, 'No tag on user messages');
eq(describeAnswerEvidence({ ...msg(), status:'error' }), null, 'No tag on error messages');
eq(describeAnswerEvidence({ ...msg(), status:'loading' }), null, 'No tag on pending messages');
eq(describeAnswerEvidence(msg()).kind, 'unsourced-live');
eq(describeAnswerEvidence(msg('demo')).kind, 'non-model');
eq(describeAnswerEvidence(msg('live', quran)).kind, 'retrieved-quran');
eq(describeAnswerEvidence(msg('live', hadith)).kind, 'retrieved-hadith');
eq(describeAnswerEvidence(msg('live', undefined, true)).kind, 'citation-blocked');
eq(describeAnswerEvidence(msg('live', quran, true)).kind, 'citation-blocked', 'Fallback outranks metadata');
no(describeAnswerEvidence(msg()).sourceUrl, 'No invented source URL');
eq(describeAnswerEvidence(msg('live', quran)).sourceUrl, quran.sourceUrl);
eq(describeAnswerEvidence(msg('live', hadith)).sourceUrl, hadith.sourceUrl);
no(describeAnswerEvidence(msg('live', {...quran, sourceUrl:'javascript:alert(1)'})).sourceUrl, 'No unsafe source links');
eq(describeAnswerEvidence(msg('live', {...quran, sourceUrl:'https://evil.test/v1/ayah/1:1/en.sahih'})).kind, 'unsourced-live');
yes(describeAnswerEvidence(msg('live', quran)).explanation.includes('Saved/imported'), 'No forged provenance claims');
yes(describeAnswerEvidence(msg()).explanation.includes('no'), 'Unsourced is explicit');
yes(describeAnswerEvidence(msg('live',undefined,true)).heading.includes('replaced'), 'Safety fallback disclosed');

for (const [value, expected] of [
 ['What is wudu?', null], ['Can you explain the five pillars?', null], ['password protection in Islam', null], ['My email is learner@example.org', 'contact'], ['07700 900123', 'contact'], ['+44 7700 900123', 'contact'], ['password: secret123', 'credential'], ['api_key = abcdefghijk', 'credential'], ['access token is xyz123456', 'credential'], [['sk', '-', 'abcdefghijklmnopqrstuvwxyz123456789'].join(''), 'credential'], [['ghp', '_', '123456789012345678901234567890'].join(''), 'credential'], ['4111 1111 1111 1111', 'payment'], ['4111 1111 1111 1112', null], ['0000 0000 0000 0000', null], ['1234567890123', null], ['', null], ['07000', null], ['zakat £1000', null], ['my contact email test@example.org and password: secret123', 'contact'],
]) {
 const result = checkChatPrivacy(value);
 if (expected === null) eq(result, null, `No false warning: ${value.slice(0,18)}`);
 else yes(result?.flags.includes(expected), `Detected ${expected}`);
 if (result) {
  no(result.warning.includes(value), 'No sensitive user text mirrored into warning');
  yes(result.warning.includes('will not submit'), 'User informed the message is blocked');
  yes(result.warning.includes('browser'), 'Local-only disclaimer');
 }
}

for (let i=0; i<50; i++) {
 const email = `user${i}@example.com`;
 yes(checkChatPrivacy(`Please reply to ${email}`)?.flags.includes('contact'), `Email ${i}`);
 const plain = `How can I improve my Salah routine? Week ${i}`;
 eq(checkChatPrivacy(plain), null, `Normal Deen question ${i}`);
}
const parsed = parseEdgeFunctionResponse({mode:'live',content:'Cautious fallback',citationSafetyFallback:true});
eq(parsed.citationSafetyFallback, true);
no(parsed.source);
const parsedConflict = parseEdgeFunctionResponse({mode:'live',content:'Cautious fallback',citationSafetyFallback:true,source:quran});
no(parsedConflict.source, 'Fallback source metadata removed');
eq(parsedConflict.citationSafetyFallback, true);
no(parseEdgeFunctionResponse({mode:'live',content:'Answer',citationSafetyFallback:'yes'}).citationSafetyFallback, 'No string coercion');
eq(parseEdgeFunctionResponse({mode:'live',content:'Answer',source:quran}).source?.sourceUrl, quran.sourceUrl);
eq(parseEdgeFunctionResponse({mode:'live',content:'Answer',source:{...quran,sourceUrl:'javascript:alert(1)'}}).source, undefined);
no(parseEdgeFunctionResponse({mode:'live',content:'Answer'}).citationSafetyFallback);
const stored = sanitizeSavedMessages([msg('live', quran,true)]);
eq(stored[0].citationSafetyFallback,true, 'Fallback flag survives save');
no(stored[0].source,'Fallback must not retain a misleading source');
const ordinaryStored = sanitizeSavedMessages([msg('live',quran)]);
eq(ordinaryStored[0].source.sourceUrl,quran.sourceUrl);
no(sanitizeSavedMessages([msg('live',{...quran,sourceUrl:'javascript:alert(1)'})])[0].source);

const ui = readFileSync(new URL('../src/components/ChatSection.tsx', import.meta.url),'utf8');
const hook = readFileSync(new URL('../src/features/chat/use-zakaria-chat.ts', import.meta.url),'utf8');
const provider = readFileSync(new URL('../src/zakaria-ai/provider/live.ts', import.meta.url),'utf8');
yes(ui.includes('describeAnswerEvidence(message)'), 'Chat renders per-message provenance');
yes(ui.includes('checkChatPrivacy(input)'), 'Chat input checked locally');
yes(ui.includes('onClick={handleSafeSend}'), 'Send button uses privacy gate');
yes(ui.includes('handleSafeSend();'), 'Enter key uses same gate');
no(ui.includes('Send anyway'), 'No option to submit flagged credentials');
yes(ui.includes('aria-label="Check before sending private information"'), 'Warning accessible');
yes(ui.includes('parseChatSourceMeta(message.source)'), 'Untrusted links validated before rendering');
yes(ui.includes('answer-evidence-disclaimer'), 'Independent status repeated in context');
yes(hook.includes('result.citationSafetyFallback === true'), 'UI accepts fallback flag');
yes(provider.includes('data.citationSafetyFallback === true'), 'Live transport preserves fallback flag');

console.log(`v87 chat trust / privacy preflight passed: ${checks}/${checks} checks`);
