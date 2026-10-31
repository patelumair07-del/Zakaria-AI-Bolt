/** v94: 60 individually named privacy regressions, never use real secrets. */
import assert from 'node:assert/strict';
import { findChatPrivacyFlags, omitSensitiveChatHistory } from '../supabase/functions/_shared/chat-privacy-guard.ts';
import { generateLiveWithConfig } from '../src/zakaria-ai/provider/live.ts';
let passed = 0;
const check = (label, actual, expected) => { assert.deepEqual(actual, expected, label); passed++; };
const credentials = [
  'password: syntheticABC', 'Password is syntheticABC', 'PASSCODE=syntheticABC', 'pin: 123456',
  'api_key=syntheticABC', 'API-KEY: syntheticABC', 'secret_key: syntheticABC',
  'access_token: syntheticABC', 'access token is syntheticABC', 'password - syntheticABC',
  'sk-abcDEFGHIJKLmnopQ', 'ghp_12345678901234567890',
  'gsk_'+'12345678901234567890', 'sb_secret_12345678901234567890',
  'AKIA'+'1234567890123456', 'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
  'authorization: bearer abc.def.ghi.jklmnopqrst',
  '-----BEGIN '+'PRIVATE KEY-----', '-----BEGIN RSA '+'PRIVATE KEY-----', '-----BEGIN OPENSSH '+'PRIVATE KEY-----',
];
const contacts = [
  'email test@example.org', 'TEST@EXAMPLE.ORG', 'firstname.lastname+tag@domain.example',
  'a_b@sample.co.uk', 'from john.doe@example.com', 'write to wudu@islam.example',
  'reply test-user@somewhere.net', 'contact name99@domain.io',
  '07123 456 789', '07123456789', '07123-456-789', '+447123456789',
  '+44 7123 456 789', '0044 7123 456 789', '+44 (0)7123 456 789', '00447123456789',
];
const cards = [
  '4111111111111111', '4242424242424242', '5555555555554444',
  '378282246310005', '6011111111111117', '4012888888881881',
  '5105105105105100', '3530111333300000',
];
const benign = [
  'How do I perform wudu?', 'Explain the meaning of sadaqah', 'Quran 2:255',
  'Surah 112 ayah 1', 'The mosque opens at 7:30 pm', '0000000000000000',
  'short password', '',
];
for (const [i, value] of credentials.entries()) check(`credential-${i}`, findChatPrivacyFlags(value), ['credential']);
for (const [i, value] of contacts.entries()) check(`contact-${i}`, findChatPrivacyFlags(value), ['contact']);
for (const [i, value] of cards.entries()) check(`payment-${i}`, findChatPrivacyFlags(value), ['payment']);
for (const [i, value] of benign.entries()) check(`benign-${i}`, findChatPrivacyFlags(value), []);
// End-to-end browser transport: clean questions work; risky text cannot leave.
const originalFetch = globalThis.fetch;
let outgoing = [];
try {
  globalThis.fetch = async (_url, opts) => {
    outgoing.push(JSON.parse(opts.body));
    return Response.json({mode:'live',content:'This is a fixed synthetic test response.'});
  };
  const config = ['https://testing.supabase.co', 'sb_publishable_fake1234', false];
  const call = (message, history=[]) => generateLiveWithConfig({message, history},...config);
  const secret = credentials[12];
  const contact = contacts[12];
  const card = cards[1];
  check('history recognizer excludes secret', omitSensitiveChatHistory([{content:secret},{content:'How to pray?'}]).length, 1);
  check('history recognizer excludes contact', omitSensitiveChatHistory([{content:contact},{content:'What is fasting?'}]).length, 1);
  check('history recognizer excludes card', omitSensitiveChatHistory([{content:card},{content:'What is zakat?'}]).length, 1);
  check('history recognizer preserves harmless history', omitSensitiveChatHistory([{content:'What is a surah?'}]).length, 1);
  const before = outgoing.length;
  const blocked = await call(secret);
  check('private current message does not fetch', outgoing.length, before);
  check('private current message returns safe mode', blocked.mode, 'demo');
  const clean = await call('What is wudu?', [{role:'user', content: secret},{role:'user', content:'What is salah?'}]);
  check('clean current question retains live mode', clean.mode, 'live');
  check('network filters previous private turn', outgoing.at(-1).history, [{role:'user',content:'What is salah?'}]);
} finally { globalThis.fetch = originalFetch; }
assert.equal(passed,60);
console.log(`v94 independent privacy regressions passed: ${passed}/60`);
console.log('Scope: synthetic detection and mocked outgoing network bodies; these are heuristic checks, not a live DLP audit.');
