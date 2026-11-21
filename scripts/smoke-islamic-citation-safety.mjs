import assert from 'node:assert/strict';
import {
  findQuranReferences,
  findInvalidQuranReferences,
  findHadithReferenceMentions,
  findHadithAttributionClaims,
  scanCitations,
  buildCitationFallbackResponse,
} from '../src/zakaria-ai/safety/scan-citations.ts';
import * as canonicalCitationSafety from '../supabase/functions/_shared/citation-safety.ts';

let passed = 0;
check('frontend entry point re-exports the exact canonical shared implementation', () => {
  assert.equal(scanCitations, canonicalCitationSafety.scanCitations);
  assert.equal(buildCitationFallbackResponse, canonicalCitationSafety.buildCitationFallbackResponse);
});

function check(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

check('detects an unsupported Qur’an reference', () => {
  assert.deepEqual(findQuranReferences("The Qur'an mentions this at 2:255."), [{ surah: 2, ayah: 255 }]);
});
check('does not mistake a clock time for a verse reference in religious context', () => {
  assert.deepEqual(findQuranReferences("The class is at 3:15 PM after the Qur'an lesson."), []);
});
check('allows a retrieved Qur’an reference through the scanner', () => {
  assert.equal(scanCitations('See 2:255.', [{ surah: 2, ayah: 255 }]).hasFindings, false);
});
check('detects impossible surah/ayah references instead of silently overlooking them', () => {
  assert.deepEqual(findInvalidQuranReferences("Surah 2:287 and Qur'an 115:1."), [
    { surah: 2, ayah: 287 }, { surah: 115, ayah: 1 },
  ]);
  assert.equal(scanCitations("Surah 2:287 appears in the Qur'an.").findings.some(f => f.type === 'quran-reference'), true);
});
check('flags fabricated references even when another legitimate verse was retrieved', () => {
  const result = scanCitations("The Qur'an 2:255 and Qur'an 999:999 both support this.", [{ surah: 2, ayah: 255 }]);
  assert.equal(result.findings.length, 1);
  assert.match(result.findings[0].reason, /outside the canonical verse boundaries/);
  assert.equal(buildCitationFallbackResponse(result.findings, null).includes("999:999"), false);
});
check("does not misclassify clocks or valid retrieved Qur\u2019an references", () => {
  assert.deepEqual(findInvalidQuranReferences("Study at 3:15 PM after Qur'an class. Surah 1:7 is on the board."), []);
});
check('detects explicit hadith numbers', () => {
  assert.deepEqual(findHadithReferenceMentions('See hadith no. 1234.'), ['hadith no. 1234']);
  assert.deepEqual(findHadithReferenceMentions('See hadith 1234.'), ['hadith 1234']);
});
check('detects book plus hadith number', () => {
  assert.deepEqual(findHadithReferenceMentions('Book 2, hadith 45 explains this.'), ['Book 2, hadith 45']);
});
check('detects specific prophetic attribution', () => {
  assert.deepEqual(findHadithAttributionClaims('The Prophet said that kindness matters.'), ['The Prophet said']);
});
check('detects prophetic attribution with a common honorific', () => {
  assert.deepEqual(findHadithAttributionClaims('The Prophet ﷺ said this.'), ['The Prophet ﷺ said']);
});
check('does not flag a general non-quotation description of prophetic teaching', () => {
  assert.deepEqual(findHadithAttributionClaims('The Prophet taught patience and kindness.'), []);
});
check('scanner flags prophetic attribution without an attached hadith source', () => {
  assert.equal(scanCitations('The Prophet said that this action is required.').findings.some(f => f.type === 'hadith-attribution'), true);
});
check('scanner flags collection and grade claims', () => {
  const result = scanCitations('This is a sahih hadith recorded in Sahih Bukhari.');
  assert.equal(result.findings.some(f => f.type === 'hadith-collection'), true);
  assert.equal(result.findings.some(f => f.type === 'hadith-grade'), true);
});
check('fallback removes unsupported citation claims instead of repeating them', () => {
  const findings = scanCitations('The Prophet said this in hadith no. 1234.').findings;
  const fallback = buildCitationFallbackResponse(findings, null);
  assert.equal(fallback.includes('1234'), false);
  assert.match(fallback, /No retrieved hadith source was attached/);
});

check('Arabic-Indic digits cannot hide an impossible Quran citation', () => {
  assert.deepEqual(findInvalidQuranReferences('سورة ٢:٩٩٩'), [{surah:2,ayah:999}]);
  assert.equal(scanCitations('سورة ٢:٩٩٩').hasFindings,true);
});
check('Eastern Arabic-Indic digits and Urdu citation labels are checked', () => {
  assert.deepEqual(findQuranReferences('قرآن ۲:۲۵۵'), [{surah:2,ayah:255}]);
  assert.equal(scanCitations('قرآن ۲:۲۵۵').hasFindings,true);
  assert.equal(scanCitations('قرآن ۲:۲۵۵',[{surah:2,ayah:255}]).hasFindings,false);
});
check('fullwidth and alternate colon typography does not bypass the scanner', () => {
  assert.deepEqual(findInvalidQuranReferences('Qur’an １１５：１'), [{surah:115,ayah:1}]);
  assert.deepEqual(findQuranReferences('Surah 2∶255'), [{surah:2,ayah:255}]);
});
check('compact explicit labels retain canonical boundaries', () => {
  assert.deepEqual(findQuranReferences('Surah2:255'), [{surah:2,ayah:255}]);
  assert.deepEqual(findInvalidQuranReferences('Quran115:1'), [{surah:115,ayah:1}]);
});
check('clock times in Arabic numerals do not become verse citations', () => {
  assert.deepEqual(findQuranReferences('The Qur’an class starts at ٣:١٥ PM.'), []);
  assert.deepEqual(findInvalidQuranReferences('Meet at ٢٥:٩٩.'), []);
});
check('a neighbouring clock does not suppress an explicitly labelled citation', () => {
  assert.deepEqual(findQuranReferences('At 3:15 PM read Surah 2:255.'),[{surah:2,ayah:255}]);
});
check('a retrieved verse does not exempt a different unsupported Unicode citation', () => {
  const result=scanCitations('Qur’an ۲:۲۵۵ and سورة ٢:٩٩٩',[{surah:2,ayah:255}]);
  assert.equal(result.findings.length,1);
  assert.match(result.findings[0].reason,/outside the canonical verse boundaries/);
  assert.doesNotMatch(buildCitationFallbackResponse(result.findings,null),/٩٩٩|999/);
});

check('unsupported hadith numbering is recognised in multiple numeral formats', () => {
  for(const input of ['Hadith no. ۱۲۳','Hadith ١٢٣','Hadith １２３']) {
    assert.equal(scanCitations(input).findings.some(f=>f.type==='hadith-reference'),true);
  }
});

console.log(`\n${passed}/${passed} Islamic citation safety smoke assertions passed.`);
