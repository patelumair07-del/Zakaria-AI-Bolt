import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseEdgeFunctionResponse } from '../src/zakaria-ai/provider/response-validation.ts';
import { parseChatSourceMeta } from '../src/features/chat/source-validation.ts';

const source = {
  reference: 'Surah Al-Baqara (2:255)',
  translation: 'Saheeh International',
  sourceUrl: 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih',
  sourceKind: 'quran-translation',
  language: 'English',
  retrievalProvider: 'alquran.cloud',
  verificationScope: 'retrieval-only',
};
const liveProviderSource = await readFile(new URL('../src/zakaria-ai/provider/live.ts', import.meta.url), 'utf8');
const chatGatewaySource = await readFile(new URL('../src/zakaria-ai/provider/chat-gateway.ts', import.meta.url), 'utf8');
const chatHookSource = await readFile(new URL('../src/features/chat/use-zakaria-chat.ts', import.meta.url), 'utf8');
const savedConversationApiSource = await readFile(new URL('../src/features/saved-conversations-api.ts', import.meta.url), 'utf8');
let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

check('accepts valid live response and Quran provenance', () => {
  const result = parseEdgeFunctionResponse({ content: 'Retrieved translation', mode: 'live', source });
  assert.equal(result?.mode, 'live');
  assert.equal(result?.source?.verificationScope, 'retrieval-only');
});
check('accepts explicit hadith source metadata without pretending it is a Quran translation', () => {
  const hadithSource = {
    reference: 'Sahih al-Bukhari 1',
    sourceUrl: 'https://sunnah.com/bukhari:1',
    sourceKind: 'hadith',
    retrievalProvider: 'sunnah.com',
    verificationScope: 'retrieval-only',
    hadithGrade: 'Reported label — source grader',
  };
  const result = parseEdgeFunctionResponse({ content: 'Source-retrieved hadith', mode: 'live', source: hadithSource });
  assert.equal(result?.source?.sourceKind, 'hadith');
  assert.equal(result?.source?.retrievalProvider, 'sunnah.com');
  assert.equal(result?.source?.translation, undefined);
  assert.equal(result?.source?.hadithGrade, hadithSource.hadithGrade);
});
check('rejects hadith metadata with an unsafe host, path, or missing retrieval markers', () => {
  const hadithSource = { reference: 'Sahih al-Bukhari 1', sourceUrl: 'https://sunnah.com/bukhari:1', sourceKind: 'hadith', retrievalProvider: 'sunnah.com', verificationScope: 'retrieval-only' };
  for (const sourceUrl of ['https://sunnah.com.evil.example/bukhari:1', 'https://sunnah.com/unrelated:1', 'http://sunnah.com/bukhari:1']) {
    assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...hadithSource, sourceUrl } })?.source, undefined);
  }
  assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...hadithSource, sourceKind: undefined } })?.source, undefined);
});
check('rejects malformed response envelope', () => {
  assert.equal(parseEdgeFunctionResponse(null), null);
  assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'unknown' }), null);
  assert.equal(parseEdgeFunctionResponse({ content: '  ', mode: 'live' }), null);
  assert.equal(parseEdgeFunctionResponse({ content: 'x'.repeat(20001), mode: 'live' }), null);
});
check('drops JavaScript and non-HTTPS source URLs', () => {
  for (const sourceUrl of ['javascript:alert(1)', 'http://api.alquran.cloud/v1/ayah/2:255/en.sahih']) {
    assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...source, sourceUrl } })?.source, undefined);
  }
});
check('drops lookalike or unrelated source hosts and paths', () => {
  for (const sourceUrl of [
    'https://api.alquran.cloud.evil.example/v1/ayah/2:255/en.sahih',
    'https://attacker.example/v1/ayah/2:255/en.sahih',
    'https://api.alquran.cloud/v1/surah/2',
    'https://user:pass@api.alquran.cloud/v1/ayah/2:255/en.sahih',
  ]) {
    assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...source, sourceUrl } })?.source, undefined);
  }
});
check('rejects Quran source URLs with query strings, fragments, or explicit ports', () => {
  for (const sourceUrl of [
    'https://api.alquran.cloud/v1/ayah/2:255/en.sahih?redirect=https://attacker.example',
    'https://api.alquran.cloud/v1/ayah/2:255/en.sahih#section',
    'https://api.alquran.cloud:443/v1/ayah/2:255/en.sahih',
  ]) {
    assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...source, sourceUrl } })?.source, undefined);
  }
});
check('rejects invalid source metadata types and oversized labels', () => {
  assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...source, reference: 255 } })?.source, undefined);
  assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...source, translation: 'x'.repeat(161) } })?.source, undefined);
  assert.equal(parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...source, sourceUrl: 'x'.repeat(501) } })?.source, undefined);
});
check('rejects Quran citations missing any required retrieval-provenance field', () => {
  for (const override of [
    { sourceKind: undefined },
    { language: undefined },
    { retrievalProvider: undefined },
    { verificationScope: undefined },
    { sourceKind: 'hadith' },
    { verificationScope: 'scholarly-verified' },
  ]) {
    const result = parseEdgeFunctionResponse({ content: 'Answer remains available', mode: 'live', source: { ...source, ...override } });
    assert.equal(result?.content, 'Answer remains available');
    assert.equal(result?.source, undefined);
  }
});
check('does not turn malformed optional source metadata into a failed answer', () => {
  const result = parseEdgeFunctionResponse({ content: 'A useful answer without a trustworthy source link.', mode: 'live', source: { ...source, sourceUrl: 'https://attacker.example' } });
  assert.equal(result?.content, 'A useful answer without a trustworthy source link.');
  assert.equal(result?.source, undefined);
});
check('preserves valid answer if optional source metadata is invalid', () => {
  const result = parseEdgeFunctionResponse({ content: 'Answer', mode: 'live', source: { ...source, reference: '' } });
  assert.equal(result?.content, 'Answer');
  assert.equal(result?.source, undefined);
});
check('allows explicit not-configured response for development-only demo or production error', () => {
  assert.equal(parseEdgeFunctionResponse({ content: 'Configure provider', mode: 'not-configured' })?.mode, 'not-configured');
});
check('accepts fixed non-live server responses for scope, safeguarding, and scholar escalation', () => {
  assert.equal(parseEdgeFunctionResponse({ content: 'Islamic topics only', mode: 'scope-blocked' })?.mode, 'scope-blocked');
  assert.equal(parseEdgeFunctionResponse({ content: 'Fixed safety reply', mode: 'safeguarding-review' })?.mode, 'safeguarding-review');
  assert.equal(parseEdgeFunctionResponse({ content: 'Contact a scholar', mode: 'scholar-escalation' })?.mode, 'scholar-escalation');
  assert.match(liveProviderSource, /data\.mode === \"scope-blocked\" \|\| data\.mode === \"safeguarding-review\" \|\| data\.mode === \"scholar-escalation\"[\s\S]{0,150}mode: \"demo\"/);
});
check('live provider bounds response bytes before JSON parsing', () => {
  assert.match(liveProviderSource, /MAX_EDGE_BODY_BYTES = 96 \* 1024/);
  assert.match(liveProviderSource, /import \{ readBoundedJsonResponse \} from/);
  assert.match(liveProviderSource, /readBoundedJsonResponse\(response, MAX_EDGE_BODY_BYTES, deadline\.signal\)/);
});
check('request timeout remains active during body consumption', () => {
  assert.match(liveProviderSource, /rawData = await deadline\.run\(\(\) => readBoundedJsonResponse\(response, MAX_EDGE_BODY_BYTES, deadline\.signal\)\);[\s\S]{0,800}finally \{\s*deadline\.cleanup\(\);/);
  assert.match(liveProviderSource, /deadline\.signal\.aborted/);
  assert.match(liveProviderSource, /response = await deadline\.run\(\(\) => fetch\(url,/);
});
check('live AI endpoint uses the shared strict Supabase configuration', () => {
  assert.match(liveProviderSource, /publicRestConfig\(/);
  assert.match(liveProviderSource, /resolveChatGateway\(url, key, gatewayMode\)/);
  assert.match(chatGatewaySource, /headers: \{ apikey: key \}/);
  assert.ok(chatGatewaySource.includes('Authorization: `Bearer ${key}`'));
  assert.match(liveProviderSource, /VITE_SUPABASE_ANON_KEY/);
});
check('live provider forbids redirect forwarding, cookies, and caching', () => {
  assert.match(liveProviderSource, /redirect: "error"/);
  assert.match(liveProviderSource, /credentials: "omit"/);
  assert.match(liveProviderSource, /cache: "no-store"/);
});
check('does not permanently cache the not-configured demo fallback', () => {
  assert.doesNotMatch(chatHookSource, /liveProviderAvailable/);
  assert.match(chatHookSource, /Recheck the live provider on every turn/);
});
check('shared source validator accepts canonical allowlisted Qur’an and hadith source URLs', () => {
  assert.equal(parseChatSourceMeta(source)?.sourceUrl, source.sourceUrl);
  const hadith = { reference: 'Sahih al-Bukhari 1', sourceUrl: 'https://sunnah.com/bukhari:1', sourceKind: 'hadith', retrievalProvider: 'sunnah.com', verificationScope: 'retrieval-only' };
  assert.equal(parseChatSourceMeta(hadith)?.sourceKind, 'hadith');
});
check('shared source validator rejects normalized, ambiguous, or hostile URL inputs', () => {
  for (const sourceUrl of [
    'https://api.alquran.cloud:443/v1/ayah/2:255/en.sahih',
    'https://API.alquran.cloud/v1/ayah/2:255/en.sahih',
    ' https://api.alquran.cloud/v1/ayah/2:255/en.sahih',
    'https://api.alquran.cloud/v1/ayah/2:255/en.sahih?next=https://attacker.example',
    'https://api.alquran.cloud/v1/ayah/2:255/en.sahih#quote',
    'https://api.alquran.cloud.evil.example/v1/ayah/2:255/en.sahih',
  ]) assert.equal(parseChatSourceMeta({ ...source, sourceUrl }), undefined, sourceUrl);
});
check('fresh responses and reloaded saved chats use the same source validator', () => {
  assert.match(liveProviderSource, /parseEdgeFunctionResponse/);
  assert.match(savedConversationApiSource, /parseChatSourceMeta.*source-validation\.ts/);
  assert.match(savedConversationApiSource, /safeSource = item\.role === "assistant" && item\.status === "live" && item\.source \? parseSource\(item\.source\)/);
  assert.match(savedConversationApiSource, /safeSource && item.citationSafetyFallback !== true \? \{ source: safeSource \}/);
});
console.log(`\n${passed}/${passed} provider response validation smoke assertions passed.`);
