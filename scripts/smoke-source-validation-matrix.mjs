import assert from 'node:assert/strict';
import { parseChatSourceMeta } from '../src/features/chat/source-validation.ts';
import { parseEdgeFunctionResponse } from '../src/zakaria-ai/provider/response-validation.ts';

const validQuran = {
  reference: 'Surah Al-Baqara (2:255)',
  translation: 'Saheeh International',
  sourceUrl: 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih',
  sourceKind: 'quran-translation',
  language: 'English',
  retrievalProvider: 'alquran.cloud',
  verificationScope: 'retrieval-only',
};
let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  if (passed % 100 === 0) console.log(`Progress: ${passed}/525 source-validation matrix checks passed`);
}

// 100 provenance contract mutations: each mandatory metadata field is tested
// against 25 incompatible value shapes or lookalikes.
const invalidSourceKinds = [
  undefined, null, '', ' ', 'Quran', 'Qur’an', 'quran', 'QURAN-TRANSLATION',
  'quran-translation ', ' quran-translation', 'hadith', 'citation', 'webpage',
  'quran-translation\n', 0, 1, -1, false, true, {}, [], ['quran-translation'],
  { value: 'quran-translation' }, 'quran-translation\u200b', 'quran-translation;hadith',
];
const invalidLanguages = [
  undefined, null, '', ' ', 'english', 'ENGLISH', 'en', 'en-GB', 'Arabic', 'Urdu',
  'English ', ' English', 'English\n', 0, 1, -1, false, true, {}, [], ['English'],
  { value: 'English' }, 'English\u200b', 'English;Arabic', 'English (approximate)',
];
const invalidProviders = [
  undefined, null, '', ' ', 'ALQURAN.CLOUD', 'AlQuran.cloud', 'alquran.cloud ',
  ' alquran.cloud', 'api.alquran.cloud', 'alquran.cloud.evil.example', 'evil.example',
  'sunnah.com', 0, 1, -1, false, true, {}, [], ['alquran.cloud'],
  { value: 'alquran.cloud' }, 'alquran.cloud\n', 'alquran.cloud\u200b',
  'alquran-cloud', 'https://alquran.cloud',
];
const invalidScopes = [
  undefined, null, '', ' ', 'retrieval', 'retrieved', 'verified', 'scholarly-verified',
  'authenticated', 'fatwa-verified', 'retrieval-only ', ' retrieval-only',
  'retrieval-only\n', 0, 1, -1, false, true, {}, [], ['retrieval-only'],
  { value: 'retrieval-only' }, 'retrieval-only\u200b', 'retrieval-only;verified',
  'independently-authenticated',
];
for (const [field, values] of [
  ['sourceKind', invalidSourceKinds],
  ['language', invalidLanguages],
  ['retrievalProvider', invalidProviders],
  ['verificationScope', invalidScopes],
]) {
  assert.equal(values.length, 25, `${field} mutation set is expected to contain 25 cases`);
  for (let index = 0; index < values.length; index += 1) {
    check(`provenance/${field}/${index + 1}`, () => {
      assert.equal(parseChatSourceMeta({ ...validQuran, [field]: values[index] }), undefined);
    });
  }
}

// 100 translation-label boundary and malformed-type cases.
const blankLabels = [
  '', ' ', '  ', '\t', '\n', '\r', '\t\n', ' \t ', '\n\n', '\r\n',
  ' '.repeat(2), '\t'.repeat(2), '\n'.repeat(2), '\r'.repeat(2),
  '\t '.repeat(3), '\n '.repeat(3), ' \r\n '.repeat(2), '\v', '\f',
  '\u00a0', '\u1680', '\u2000', '\u3000', '\u2028', '\u2029',
];
const malformedLabels = [
  undefined, null, 0, 1, -1, false, true, {}, [], ['label'], { label: 'label' },
  ...Array.from({ length: 64 }, (_, index) => 'x'.repeat(161 + index)),
];
assert.equal(blankLabels.length, 25);
assert.equal(malformedLabels.length, 75);
for (let index = 0; index < blankLabels.length; index += 1) {
  check(`translation-label/blank/${index + 1}`, () => {
    assert.equal(parseChatSourceMeta({ ...validQuran, translation: blankLabels[index] }), undefined);
  });
}
for (let index = 0; index < malformedLabels.length; index += 1) {
  check(`translation-label/malformed-or-oversize/${index + 1}`, () => {
    assert.equal(parseChatSourceMeta({ ...validQuran, translation: malformedLabels[index] }), undefined);
  });
}

// 100 hostile, ambiguous, or malformed URL cases across host and path checks.
const hostileHosts = [
  'api.alquran.cloud.evil.example', 'evil-api.alquran.cloud', 'api-alquran.cloud',
  'alquran.cloud.evil.example', 'api.alquran.cloud@evil.example',
  'api%2ealquran.cloud.evil.example', 'api.alquran.cloud.', 'api.alquran.cloud..',
  'alquran.cloud',
];
const hostilePaths = [
  '/v1/ayah/2:255/en.sahih', '/v1/ayah/2:255/en.sahih/', '/v1/ayah/2:255/en.sahih?x=1',
  '/v1/ayah/2:255/en.sahih#x', '/v1/surah/2', '/v1/ayah/0:255/en.sahih',
  '/v1/ayah/2:0/en.sahih', '/v1/ayah/2:255/en.sahih/extra',
  '/v1/ayah/2%3A255/en.sahih', '/v1/ayah/2:255/ar.alafasy',
];
for (let hostIndex = 0; hostIndex < hostileHosts.length; hostIndex += 1) {
  for (let pathIndex = 0; pathIndex < hostilePaths.length; pathIndex += 1) {
    check(`url-host-path/${hostIndex + 1}/${pathIndex + 1}`, () => {
      const sourceUrl = `https://${hostileHosts[hostIndex]}${hostilePaths[pathIndex]}`;
      assert.equal(parseChatSourceMeta({ ...validQuran, sourceUrl }), undefined, sourceUrl);
    });
  }
}
const canonicalHostUrlAttacks = [
  'http://api.alquran.cloud/v1/ayah/2:255/en.sahih',
  'https://api.alquran.cloud:443/v1/ayah/2:255/en.sahih',
  'https://api.alquran.cloud:444/v1/ayah/2:255/en.sahih',
  'https://user@api.alquran.cloud/v1/ayah/2:255/en.sahih',
  'https://user:pass@api.alquran.cloud/v1/ayah/2:255/en.sahih',
  'https://api.alquran.cloud/v1/ayah/2:255/en.sahih?redirect=https://evil.example',
  'https://api.alquran.cloud/v1/ayah/2:255/en.sahih#fragment',
  ' https://api.alquran.cloud/v1/ayah/2:255/en.sahih',
  'https://API.alquran.cloud/v1/ayah/2:255/en.sahih',
  'https://api.alquran.cloud/v1/ayah/2:255/en.sahih\n',
];
for (let index = 0; index < canonicalHostUrlAttacks.length; index += 1) {
  check(`url-canonical-form/${index + 1}`, () => {
    assert.equal(parseChatSourceMeta({ ...validQuran, sourceUrl: canonicalHostUrlAttacks[index] }), undefined);
  });
}

// 100 malformed metadata shape cases for both reference and URL fields.
const invalidReferenceTypes = [
  undefined, null, 0, 1, -1, false, true, {}, [], ['reference'], { value: 'reference' },
  () => 'reference', Symbol('reference'), 1n, new Date(), new Map(), new Set(),
  /reference/, new Uint8Array(), Promise.resolve('reference'), () => undefined,
  Number.NaN, Number.POSITIVE_INFINITY, new Error('reference'), Object.create(null),
];
const invalidReferenceStrings = [
  ...Array.from({ length: 25 }, (_, index) => 'R'.repeat(161 + index)),
];
for (let index = 0; index < invalidReferenceTypes.length; index += 1) {
  check(`shape/reference-type/${index + 1}`, () => {
    assert.equal(parseChatSourceMeta({ ...validQuran, reference: invalidReferenceTypes[index] }), undefined);
  });
}
for (let index = 0; index < invalidReferenceStrings.length; index += 1) {
  check(`shape/reference-length/${index + 1}`, () => {
    assert.equal(parseChatSourceMeta({ ...validQuran, reference: invalidReferenceStrings[index] }), undefined);
  });
}
const invalidUrlTypes = [
  undefined, null, 0, 1, -1, false, true, {}, [], ['https://api.alquran.cloud/'],
  { url: 'https://api.alquran.cloud/' }, () => validQuran.sourceUrl, Symbol('url'), 1n,
  new Date(), new Map(), new Set(), /https/, new Uint8Array(), Promise.resolve('url'), () => undefined,
  Number.NaN, Number.POSITIVE_INFINITY, new Error('url'), Object.create(null),
];
for (let index = 0; index < invalidUrlTypes.length; index += 1) {
  check(`shape/url-type/${index + 1}`, () => {
    assert.equal(parseChatSourceMeta({ ...validQuran, sourceUrl: invalidUrlTypes[index] }), undefined);
  });
}
const invalidUrlStrings = [
  '', ' ', 'not a URL', 'javascript:alert(1)', 'data:text/html,hi', 'file:///etc/passwd',
  'http://api.alquran.cloud/v1/ayah/2:255/en.sahih', 'https://evil.example/v1/ayah/2:255/en.sahih',
  'https://api.alquran.cloud/v1/ayah/2:255/en.sahih?x=1', 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih#x',
  ...Array.from({ length: 9 }, (_, index) => `https://evil-${index}.example/v1/ayah/2:255/en.sahih`),
  'x'.repeat(501), 'https://api.alquran.cloud/', 'https://api.alquran.cloud/v1/ayah/2:255',
  'https://api.alquran.cloud/v1/ayah/2:255/en.sahih/', 'https://api.alquran.cloud:443/v1/ayah/2:255/en.sahih',
  'https://api.alquran.cloud.evil.example/v1/ayah/2:255/en.sahih',
];
assert.equal(invalidUrlStrings.length, 25);
for (let index = 0; index < invalidUrlStrings.length; index += 1) {
  check(`shape/url-string/${index + 1}`, () => {
    assert.equal(parseChatSourceMeta({ ...validQuran, sourceUrl: invalidUrlStrings[index] }), undefined);
  });
}

// 125 provider-pipeline checks: malformed optional source metadata is always
// removed without dropping an otherwise non-empty live answer.
const preservationMutations = [
  ['sourceKind', invalidSourceKinds],
  ['language', invalidLanguages],
  ['retrievalProvider', invalidProviders],
  ['verificationScope', invalidScopes],
  ['translation', [...blankLabels]],
];
for (const [field, values] of preservationMutations) {
  for (let index = 0; index < 25; index += 1) {
    check(`answer-preservation/${field}/${index + 1}`, () => {
      const response = parseEdgeFunctionResponse({
        mode: 'live',
        content: 'Answer text must remain available when the optional citation is rejected.',
        source: { ...validQuran, [field]: values[index] },
      });
      assert.equal(response?.content, 'Answer text must remain available when the optional citation is rejected.');
      assert.equal(response?.source, undefined);
    });
  }
}

assert.equal(passed, 525, 'The offline verifier expects exactly 525 meaningful source-validation matrix checks');
console.log(`\n${passed}/${passed} source-validation matrix assertions passed.`);
