import assert from 'node:assert/strict';
import {
  findQuranReferences,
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

console.log(`\n${passed}/${passed} Islamic citation safety smoke assertions passed.`);
