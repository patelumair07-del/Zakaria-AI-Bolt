import assert from 'node:assert/strict';
import { parseChatSourceMeta } from '../src/features/chat/source-validation.ts';
import { getSurahMeta } from '../src/zakaria-ai/quran/surahs.ts';

// Exercise valid canonical source records across bounded URL and label inputs.
// These cases complement the rejection-heavy hostile-input matrix.
let passed = 0;
function check(name, fn) {
  try { fn(); } catch (error) { console.error(`FAIL ${name}:`, error); throw error; }
  passed += 1;
  if (passed % 250 === 0) console.log(`Progress: ${passed}/1500 valid-source checks passed`);
}

const quranBase = {
  sourceKind: 'quran-translation', language: 'English',
  retrievalProvider: 'alquran.cloud', verificationScope: 'retrieval-only',
};
// 750 valid Quran translation metadata records across canonical numeric paths
// and varying, bounded reference/translation labels.
for (let i = 0; i < 750; i++) {
  const surah = (i % 114) + 1;
  const ayah = (Math.floor(i / 114) % getSurahMeta(surah).numberOfAyahs) + 1;
  const reference = ` Surah ${surah} (${surah}:${ayah}) `;
  const translation = ` Translation-${String(i).padStart(4, '0')} `;
  const sourceUrl = `https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/en.sahih`;
  check(`valid-quran/${i}`, () => {
    const parsed = parseChatSourceMeta({ ...quranBase, reference, translation, sourceUrl });
    assert.ok(parsed, 'canonical Quran translation record should be accepted');
    assert.equal(parsed.sourceUrl, sourceUrl);
    assert.equal(parsed.reference, reference.trim());
    assert.equal(parsed.translation, translation.trim());
    assert.equal(parsed.verificationScope, 'retrieval-only');
  });
}

const collections = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah'];
// 750 valid hadith metadata records across allowlisted collection slugs,
// positive numeric identifiers, optional grade-label handling and label trims.
for (let i = 0; i < 750; i++) {
  const collection = collections[i % collections.length];
  const id = (Math.floor(i / collections.length) % 999999) + 1;
  const reference = ` ${collection} ${id} `;
  const sourceUrl = `https://sunnah.com/${collection}:${id}`;
  const grade = i % 3 === 0 ? ` Source grade label ${i} ` : undefined;
  check(`valid-hadith/${i}`, () => {
    const parsed = parseChatSourceMeta({
      reference, sourceUrl, sourceKind: 'hadith', retrievalProvider: 'sunnah.com',
      verificationScope: 'retrieval-only', ...(grade !== undefined ? { hadithGrade: grade } : {}),
    });
    assert.ok(parsed, 'canonical hadith retrieval record should be accepted');
    assert.equal(parsed.sourceUrl, sourceUrl);
    assert.equal(parsed.reference, reference.trim());
    assert.equal(parsed.verificationScope, 'retrieval-only');
    if (grade !== undefined) assert.equal(parsed.hadithGrade, grade.trim());
    else assert.equal(parsed.hadithGrade, undefined);
  });
}

assert.equal(passed, 1500, 'Expected exactly 1500 valid-source property checks');
console.log(`\n${passed}/${passed} valid-source property assertions passed.`);
