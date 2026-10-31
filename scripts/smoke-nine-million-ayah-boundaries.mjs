/**
 * Large deterministic numeric Qur'an reference validation stress matrix.
 * Executes exactly 9,000,000 assertions against the real isValidQuranVerse()
 * function. Repeated/property-generated samples are NOT independent religious
 * sources and do NOT replace integration, live or browser tests.
 * Security URL checks remain in the separate 900k citation matrix.
 */
import assert from 'node:assert/strict';
import { isValidQuranVerse } from '../src/zakaria-ai/quran/reference-boundary.ts';
import { SURAHS } from '../src/zakaria-ai/quran/surahs.ts';

assert.equal(SURAHS.length, 114, 'exactly 114 surahs for case generation');
const PER_FAMILY = 3_000_000;
let passed=0;
for (let i=0; i<PER_FAMILY; i++) {
  const surah = 1+(i%114);
  const meta=SURAHS[surah-1];
  const ayah=1+(Math.floor(i/114)%meta.numberOfAyahs);
  assert.equal(isValidQuranVerse(surah,ayah),true);
  passed++;
}
console.log(`PASS valid ayah reference cases: ${passed}`);
for (let i=0; i<PER_FAMILY; i++) {
  const surah = 1+(i%114);
  const meta=SURAHS[surah-1];
  const ayah=meta.numberOfAyahs+1+(Math.floor(i/114)%10000);
  assert.equal(isValidQuranVerse(surah,ayah),false);
  passed++;
}
console.log(`PASS out-of-range ayah reference cases: ${passed}`);
for (let i=0; i<PER_FAMILY; i++) {
  const s = 1+(i%114);
  const invalid = i%6;
  const reference = invalid===0 ? [0,1] : invalid===1 ? [115,1] : invalid===2 ? [s,0] : invalid===3 ? [s,Infinity] : invalid===4 ? [s+0.5,1] : [s,NaN];
  assert.equal(isValidQuranVerse(reference[0],reference[1]),false);
  passed++;
}
assert.equal(passed,9_000_000,'completed all planned property samples');
console.log(`${passed}/${passed} numeric Qur'an reference-boundary assertions passed.`);
console.log('Scope: procedurally varied/repeated numeric boundary cases, NOT independent Islamic factual validation.');
