/**
 * Deterministic 90M numeric boundary stress ASSERTIONS (not 90M unique cases).
 * Purpose: regression/performance stability of the actual production numeric
 * ayah-boundary function, not evidence of Qur'an text/source correctness.
 */
import assert from 'node:assert/strict';
import { isValidQuranVerse } from '../src/zakaria-ai/quran/reference-boundary.ts';
import { SURAHS } from '../src/zakaria-ai/quran/surahs.ts';
const CASES=10_000_000;
let passed=0;
const families=[
  ['first ayah valid', (s,m,i)=>[s,1,true]],
  ['last ayah valid', (s,m,i)=>[s,m.numberOfAyahs,true]],
  ['rotating valid ayah', (s,m,i)=>[s,1+(Math.floor(i/114)%m.numberOfAyahs),true]],
  ['zero ayah invalid', (s,m,i)=>[s,0,false]],
  ['negative ayah invalid', (s,m,i)=>[s,-1-(i%17),false]],
  ['over-limit ayah invalid', (s,m,i)=>[s,m.numberOfAyahs+1+(i%19),false]],
  ['zero surah invalid', (s,m,i)=>[0,1+(i%10),false]],
  ['out-of-range surah invalid', (s,m,i)=>[115+(i%9),1,false]],
  ['fractional ayah invalid', (s,m,i)=>[s,1.5+(i%10),false]],
];
for(const [label,make] of families){
  for(let i=0;i<CASES;i++){
    const s=1+(i%114), m=SURAHS[s-1];
    const [surah,ayah,expected]=make(s,m,i);
    assert.equal(isValidQuranVerse(surah,ayah),expected,label);
    passed++;
  }
  console.log(`PASS ${label}: ${CASES} repeated/property-generated assertions`);
}
assert.equal(passed,90_000_000);
console.log(`v94 numeric stress passed: ${passed}/${passed} assertions.`);
console.log('Scope: repeated boundary patterns across 114 surahs, NOT independently chosen cases, live API verification or scholarly assessment.');
