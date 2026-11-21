import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  formatHadithUnavailable,
  formatRetrievedHadith,
  hasExplicitHadithReference,
  lookupHadithByReference,
  parseExplicitHadithReference,
} from '../supabase/functions/_shared/hadith-lookup.ts';

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

const bukhari = parseExplicitHadithReference('Please retrieve Sahih al-Bukhari hadith no. 1');
await check('parses one explicit supported Bukhari reference', () => {
  assert.deepEqual(bukhari, { collectionSlug: 'bukhari', collectionName: 'Sahih al-Bukhari', hadithNumber: '1' });
});
await check('parses an explicit Muslim reference', () => {
  assert.equal(parseExplicitHadithReference('Sahih Muslim 12')?.collectionSlug, 'muslim');
  assert.equal(parseExplicitHadithReference('Sahih Muslim 12')?.hadithNumber, '12');
});
await check('detects numbered references even when collection is unsupported', () => {
  assert.equal(hasExplicitHadithReference('Musnad Ahmad hadith no. 22'), true);
  assert.equal(parseExplicitHadithReference('Musnad Ahmad hadith no. 22'), null);
});
await check('rejects collection-less and multiple/contradictory references', () => {
  assert.equal(hasExplicitHadithReference('What is hadith number 4?'), true);
  assert.equal(parseExplicitHadithReference('What is hadith number 4?'), null);
  assert.equal(parseExplicitHadithReference('Bukhari 1 and Muslim 2'), null);
  assert.equal(parseExplicitHadithReference('Bukhari 1 and hadith no. 5'), null);
});
await check('does not call the source when the API key is missing', async () => {
  let called = false;
  const result = await lookupHadithByReference(bukhari, undefined, async () => { called = true; throw new Error('should not fetch'); });
  assert.deepEqual(result, { ok: false, reason: 'not-configured' });
  assert.equal(called, false);
});
await check('retrieves exact matching English source record and reported grading', async () => {
  let requestedUrl = '';
  let apiKey = '';
  const fetchMock = async (input, init) => {
    requestedUrl = String(input);
    apiKey = init.headers['X-API-Key'];
    return new Response(JSON.stringify({
      collection: 'bukhari',
      hadithNumber: '1',
      hadith: [{ lang: 'en', chapterNumber: '1', chapterTitle: 'Revelation', body: 'Actions are judged by intentions.' }],
      grades: [{ graded_by: 'Test source grader', grade: 'Reported label' }],
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const result = await lookupHadithByReference(bukhari, 'secret-test-key', fetchMock);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(requestedUrl, 'https://api.sunnah.com/v1/collections/bukhari/hadiths/1');
  assert.equal(apiKey, 'secret-test-key');
  assert.equal(result.hadith.englishText, 'Actions are judged by intentions.');
  assert.deepEqual(result.hadith.grades, [{ grader: 'Test source grader', grade: 'Reported label' }]);
  assert.equal(result.hadith.sourceUrl, 'https://sunnah.com/bukhari:1');
});
await check('never infers a grade when the source supplies none', async () => {
  const result = await lookupHadithByReference(bukhari, 'key', async () => new Response(JSON.stringify({
    collection: 'bukhari', hadithNumber: 1, hadith: [{ lang: 'en', body: 'Source wording only.' }],
  }), { status: 200, headers: { 'content-type': 'application/json' } }));
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.hadith.grades, []);
});
await check('rejects mismatched collection/number, malformed JSON and non-JSON responses', async () => {
  const goodHeaders = { 'content-type': 'application/json' };
  const mismatch = await lookupHadithByReference(bukhari, 'key', async () => new Response(JSON.stringify({ collection: 'muslim', hadithNumber: 1, hadith: [{ lang: 'en', body: 'Wrong record' }] }), { status: 200, headers: goodHeaders }));
  assert.deepEqual(mismatch, { ok: false, reason: 'not-found' });
  const invalid = await lookupHadithByReference(bukhari, 'key', async () => new Response('{broken', { status: 200, headers: goodHeaders }));
  assert.deepEqual(invalid, { ok: false, reason: 'invalid-response' });
  const nonJson = await lookupHadithByReference(bukhari, 'key', async () => new Response('no', { status: 200, headers: { 'content-type': 'text/plain' } }));
  assert.deepEqual(nonJson, { ok: false, reason: 'invalid-response' });
});
await check('rejects non-success responses and does not follow redirects', async () => {
  const notFound = await lookupHadithByReference(bukhari, 'key', async () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } }));
  assert.deepEqual(notFound, { ok: false, reason: 'unavailable' });
  let redirectMode = '';
  await lookupHadithByReference(bukhari, 'key', async (_url, init) => {
    redirectMode = init.redirect;
    throw new TypeError('redirect rejected by fetch');
  });
  assert.equal(redirectMode, 'error');
});
await check('formatted answer names retrieval limits and does not manufacture a grading', async () => {
  const result = await lookupHadithByReference(bukhari, 'key', async () => new Response(JSON.stringify({
    collection: 'bukhari', hadithNumber: 1, hadith: [{ lang: 'en', body: 'Exact source text.' }],
  }), { status: 200, headers: { 'content-type': 'application/json' } }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const formatted = formatRetrievedHadith(result.hadith);
  assert.match(formatted, /Exact source text\./);
  assert.match(formatted, /did not provide an authenticity grade/);
  assert.match(formatted, /not an independent scholarly authentication or a fatwa/);
});
await check('failure messages refuse to guess source text or grading', () => {
  assert.match(formatHadithUnavailable('not-configured'), /won’t invent its wording, number, or grade/i);
  assert.match(formatHadithUnavailable('timeout'), /won’t guess its wording or grade/i);
});
await check('lookup endpoint and output metadata are restricted to Sunnah.com source paths', async () => {
  const result = await lookupHadithByReference(bukhari, 'key', async () => new Response(JSON.stringify({ collection: 'bukhari', hadithNumber: 1, hadith: [{ lang: 'en', body: 'Safe.' }] }), { status: 200, headers: { 'content-type': 'application/json' } }));
  assert.equal(result.ok, true);
  if (result.ok) assert.match(result.hadith.sourceUrl, /^https:\/\/sunnah\.com\/(?:bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):\d+$/);
});
await check('runtime allowlist rejects malformed collection slugs and numbers before fetch', async () => {
  let called = false;
  const malicious = await lookupHadithByReference({ collectionSlug: 'bukhari/../../secrets', collectionName: 'Sahih al-Bukhari', hadithNumber: '1' }, 'key', async () => { called = true; throw new Error('must not fetch'); });
  assert.deepEqual(malicious, { ok: false, reason: 'invalid-response' });
  const malformedNumber = await lookupHadithByReference({ collectionSlug: 'bukhari', collectionName: 'Sahih al-Bukhari', hadithNumber: '1?x=1' }, 'key', async () => { called = true; throw new Error('must not fetch'); });
  assert.deepEqual(malformedNumber, { ok: false, reason: 'invalid-response' });
  const mismatchedLabel = await lookupHadithByReference({ collectionSlug: 'bukhari', collectionName: 'Sahih Muslim', hadithNumber: '1' }, 'key', async () => { called = true; throw new Error('must not fetch'); });
  assert.deepEqual(mismatchedLabel, { ok: false, reason: 'invalid-response' });
  assert.equal(called, false);
});

await check('system instructions accurately describe the exact-reference lookup capability', async () => {
  const edge = await readFile(new URL('../supabase/functions/zakaria-ai-chat/index.ts', import.meta.url), 'utf8');
  assert.match(edge, /Explicitly numbered references in the supported collections are handled by the server-side source lookup/);
  assert.doesNotMatch(edge, /cannot verify hadith references at this time/);
  const repeatedSafetyRule = edge.match(/Never fabricate a hadith, narrator, collection, book number/g) ?? [];
  assert.equal(repeatedSafetyRule.length, 1);
});

await check('Edge Function handles exact hadith references server-side before provider generation', async () => {
  const edge = await readFile(new URL('../supabase/functions/zakaria-ai-chat/index.ts', import.meta.url), 'utf8');
  const clientProvider = await readFile(new URL('../src/zakaria-ai/provider/live.ts', import.meta.url), 'utf8');
  assert.match(edge, /hasExplicitHadithReference\(message\)/);
  assert.match(edge, /Deno\.env\.get\("SUNNAH_COM_API_KEY"\)/);
  assert.match(edge, /lookupHadithByReference\([\s\S]{0,180}SUNNAH_COM_API_KEY/);
  assert.ok(edge.indexOf('if (hasExplicitHadithReference(message))') < edge.indexOf('const providerKey = Deno.env.get("ZAKARIA_AI_PROVIDER_KEY")'));
  assert.doesNotMatch(clientProvider, /SUNNAH_COM_API_KEY/);
});
await check('recognises the same numbered hadith in Arabic-Indic and fullwidth digits', () => {
  assert.deepEqual(parseExplicitHadithReference('Sahih Bukhari ١'), bukhari);
  assert.equal(hasExplicitHadithReference('Hadith １２'), true);
  assert.equal(parseExplicitHadithReference('Sahih Muslim ۱۲')?.hadithNumber, '12');
});
await check('mixed numeral competing and invalid collection references remain ambiguous', () => {
  assert.equal(parseExplicitHadithReference('Bukhari 1 and Muslim ٢'), null);
  assert.equal(parseExplicitHadithReference('Bukhari 1 and Muslim ٠'), null);
  assert.equal(parseExplicitHadithReference('Bukhari 1 and Muslim ٠٢'), null);
});
await check('zero hadith identifier is rejected at runtime before any request', async () => {
  let calls=0;
  const result=await lookupHadithByReference({...bukhari,hadithNumber:'0'},'synthetic',async()=>{calls++;throw Error('unexpected');});
  assert.deepEqual(result,{ok:false,reason:'invalid-response'});
  assert.equal(calls,0);
});

console.log(`\n${passed}/${passed} hadith lookup smoke assertions passed.`);
