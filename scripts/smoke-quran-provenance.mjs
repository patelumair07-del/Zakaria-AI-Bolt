import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const frontend = await readFile(new URL('../src/zakaria-ai/quran/lookup.ts', import.meta.url), 'utf8');
const edge = await readFile(new URL('../supabase/functions/zakaria-ai-chat/index.ts', import.meta.url), 'utf8');
const instructions = await readFile(new URL('../src/zakaria-ai/instructions.ts', import.meta.url), 'utf8');
const lookupTests = await readFile(new URL('../src/zakaria-ai/quran/__tests__/lookup.test.ts', import.meta.url), 'utf8');
const integrationTests = await readFile(new URL('../src/zakaria-ai/quran/__tests__/integration.test.ts', import.meta.url), 'utf8');
const providerTypes = await readFile(new URL('../src/zakaria-ai/provider/types.ts', import.meta.url), 'utf8');
const liveProvider = await readFile(new URL('../src/zakaria-ai/provider/live.ts', import.meta.url), 'utf8');
const chatTypes = await readFile(new URL('../src/features/chat/types.ts', import.meta.url), 'utf8');
const chatUi = await readFile(new URL('../src/components/ChatSection.tsx', import.meta.url), 'utf8');
const passthroughTests = await readFile(new URL('../src/zakaria-ai/provider/__tests__/source-passthrough.test.ts', import.meta.url), 'utf8');
const responseValidation = await readFile(new URL('../src/zakaria-ai/provider/response-validation.ts', import.meta.url), 'utf8');
const sharedSourceValidation = await readFile(new URL('../src/features/chat/source-validation.ts', import.meta.url), 'utf8');
const edgeHadithLookup = await readFile(new URL('../supabase/functions/_shared/hadith-lookup.ts', import.meta.url), 'utf8');

const label = "RETRIEVED QUR'AN TRANSLATION SOURCE";
const endpoint = 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih';
let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

check('frontend source block uses retrieval-only terminology', () => {
  assert.ok(frontend.includes(label));
  assert.ok(!frontend.includes("VERIFIED QUR'AN SOURCE"));
  assert.match(frontend, /does not independently establish the accuracy of interpretation or tafsir/);
});
check('edge prompt uses the same retrieval-only label', () => {
  assert.ok(edge.includes(label));
  assert.ok(!edge.includes("VERIFIED QUR'AN SOURCE"));
  assert.match(edge, /this is retrieval, not scholarly verification/);
});
check('frontend and edge prompts explain retrieval is not interpretation verification', () => {
  assert.match(instructions, /does not independently establish the accuracy of interpretation or tafsir/);
  assert.match(edge, /does not independently establish the accuracy of interpretation or tafsir/);
});
check('Qur’an source tests expect the actual API endpoint', () => {
  assert.ok(lookupTests.includes(endpoint));
  assert.ok(integrationTests.includes(endpoint));
  assert.ok(!lookupTests.includes('https://quran.com/2:255'));
  assert.ok(!integrationTests.includes('https://quran.com/2:255'));
});
check('server returns structured translation provenance', () => {
  for (const field of ['sourceKind: "quran-translation"', 'language: "English"', 'retrievalProvider: "alquran.cloud"', 'verificationScope: "retrieval-only"']) {
    assert.ok(edge.includes(field), `missing edge metadata: ${field}`);
  }
});
check('provenance metadata is typed and passed through to the UI', () => {
  assert.match(providerTypes, /import type \{ ChatMessage, ChatSourceMeta \}/);
  for (const source of [chatTypes, passthroughTests, sharedSourceValidation]) {
    assert.ok(source.includes('retrievalProvider'));
    assert.ok(source.includes('verificationScope'));
  }
  assert.match(liveProvider, /parseEdgeFunctionResponse/);
  assert.match(chatUi, /not proof of a successful retrieval, independently verified tafsir, or a religious ruling/);
  assert.match(chatUi, /View retrieved translation/);
});
check('Qur’an lookups reject unexpected HTTP redirects in browser and Edge paths', () => {
  assert.match(frontend, /redirect: "error"/);
  assert.match(edge, /redirect: "error"/);
  assert.match(edgeHadithLookup, /redirect: "error"/);
  assert.match(lookupTests, /redirect safety/);
  assert.match(lookupTests, /redirect: "error"/);
});
check('explicit Qur’an references fail closed when source retrieval fails', () => {
  assert.match(edge, /if \(!lookupResult\.ok\)[\s\S]*?return jsonResponse\(\{ error: "quran_source_unavailable" \}, 424\)/);
  assert.match(liveProvider, /response\.status === 424/);
  assert.match(liveProvider, /I couldn’t retrieve that Qur’an verse/);
  assert.match(passthroughTests, /retrievalProvider/);
});
console.log(`\n${passed}/${passed} Qur’an provenance smoke assertions passed.`);
