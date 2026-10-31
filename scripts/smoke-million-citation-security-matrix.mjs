/**
 * Deterministic 900k-case citation-metadata regression matrix.
 * Every case invokes the real parser or reference matcher, not a stub.
 * This does not constitute 900k independently selected examples or proof of
 * correctness. It validates nine property families over varied inputs.
 */
import assert from 'node:assert/strict';
import { parseChatSourceMeta, sourceReferenceMatchesUrl } from '../src/features/chat/source-validation.ts';
import { getSurahMeta } from '../src/zakaria-ai/quran/surahs.ts';

const PER_FAMILY = 100_000;
const FAMILIES = 9;
let passed = 0;
function equal(actual, expected, label) {
  assert.equal(actual, expected, `citation security ${label}`);
  passed += 1;
}
function quranFor(i) {
  const surah = 1 + (i % 114);
  const ayah = 1 + ((i * 37 + Math.floor(i / 114)) % getSurahMeta(surah).numberOfAyahs);
  const reference = `Surah Sample ${surah}:${ayah} (case ${i})`;
  const sourceUrl = `https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/en.sahih`;
  return {
    reference, sourceUrl,
    translation: `Test label ${i}`,
    sourceKind: 'quran-translation', language: 'English',
    retrievalProvider: 'alquran.cloud', verificationScope: 'retrieval-only',
  };
}
const BOOKS = [
  ['bukhari', 'Sahih al-Bukhari'],
  ['muslim', 'Sahih Muslim'],
  ['abudawud', 'Sunan Abu Dawud'],
  ['tirmidhi', 'Sunan Tirmidhi'],
  ['nasai', "Sunan Nasa'i"],
  ['ibnmajah', 'Sunan Ibn Majah'],
];
function hadithFor(i) {
  const [code, title] = BOOKS[i % BOOKS.length];
  const number = 1 + (i % 999_999);
  return {
    reference: `${title} ${number}`,
    sourceUrl: `https://sunnah.com/${code}:${number}`,
    sourceKind: 'hadith', retrievalProvider: 'sunnah.com',
    verificationScope: 'retrieval-only',
    hadithGrade: 'Grade only if supplied by provider',
  };
}
function runFamily(label, callback) {
  const before = passed;
  for (let i = 0; i < PER_FAMILY; i += 1) callback(i);
  assert.equal(passed - before, PER_FAMILY, `${label} family accounting`);
  console.log(`PASS ${label}: ${PER_FAMILY} cases; cumulative ${passed}`);
}

runFamily('allowlisted Quran record, bound reference', (i) => {
  const valid = quranFor(i);
  equal(parseChatSourceMeta(valid)?.sourceUrl, valid.sourceUrl, `Quran valid/${i}`);
});
runFamily('allowlisted hadith collection and ID', (i) => {
  const valid = hadithFor(i);
  equal(parseChatSourceMeta(valid)?.reference, valid.reference, `hadith valid/${i}`);
});
runFamily('trim label while retaining canonical link', (i) => {
  const valid = quranFor(i);
  equal(parseChatSourceMeta({...valid, reference: `  ${valid.reference}  `})?.reference, valid.reference, `trim/${i}`);
});
runFamily('deny attacker-controlled lookalike domains', (i) => {
  const valid = quranFor(i);
  equal(parseChatSourceMeta({...valid, sourceUrl: valid.sourceUrl.replace('api.alquran.cloud', `api.alquran.cloud.${i}.invalid`)}), undefined, `hostname/${i}`);
});
runFamily('deny Quran URL/reference mismatches', (i) => {
  const valid = quranFor(i);
  const wrongReference = valid.reference.replace(/(\d+):(\d+)/, (_, surah, ayah) => `${surah}:${Number(ayah) + 1}`);
  equal(sourceReferenceMatchesUrl(wrongReference, valid.sourceUrl), false, `reference mismatch/${i}`);
});
runFamily('deny unverified provenance claims', (i) => {
  const valid = quranFor(i);
  equal(parseChatSourceMeta({...valid, verificationScope: `scholarly-verified-${i}`}), undefined, `provenance/${i}`);
});
runFamily('deny source tracking-query injection', (i) => {
  const valid = quranFor(i);
  equal(parseChatSourceMeta({...valid, sourceUrl: `${valid.sourceUrl}?tracking=${i}`}), undefined, `query/${i}`);
});
runFamily('deny wrong hadith collection reference', (i) => {
  const valid = hadithFor(i);
  const replacement = valid.sourceUrl.includes('/bukhari:') ? 'muslim' : 'bukhari';
  const wrongSourceUrl = valid.sourceUrl.replace(/\/(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):/, `/${replacement}:`);
  equal(parseChatSourceMeta({...valid, sourceUrl: wrongSourceUrl}), undefined, `hadith wrong book/${i}`);
});
runFamily('deny non-string Quran translation labels', (i) => {
  const valid = quranFor(i);
  equal(parseChatSourceMeta({...valid, translation: {value: `case-${i}`}}), undefined, `translation type/${i}`);
});

assert.equal(passed, PER_FAMILY * FAMILIES, 'Expected 900000 individually executed assertions');
console.log(`${passed}/${passed} citation-security regression assertions passed.`);
console.log('Scope: deterministic property cases for URL, reference, provenance, and metadata parsing; not live provider, doctrinal, or database verification.');
