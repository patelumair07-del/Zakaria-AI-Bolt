/** Deterministic, dependency-free security stress tests for citation metadata.
 * These are generated, distinct parser calls with independently asserted outputs.
 * A passing test validates the allowlist/parser contract, not religious accuracy.
 */
import assert from 'node:assert/strict';
import { parseChatSourceMeta } from '../src/features/chat/source-validation.ts';
import { getSurahMeta } from '../src/zakaria-ai/quran/surahs.ts';

const quran = {reference:'Surah Al-Baqara (2:255)',translation:'Saheeh International',sourceUrl:'https://api.alquran.cloud/v1/ayah/2:255/en.sahih',sourceKind:'quran-translation',language:'English',retrievalProvider:'alquran.cloud',verificationScope:'retrieval-only'};
const hadith = {reference:'Sahih al-Bukhari 1',sourceUrl:'https://sunnah.com/bukhari:1',sourceKind:'hadith',retrievalProvider:'sunnah.com',verificationScope:'retrieval-only'};
let passed=0;
function check(id, fn){try {fn();passed++;}catch(error){console.error(`FAIL ${id}: ${error.message}`);throw error;}}

// 1,400 valid canonical URLs. Change both the citation identifier and the
// reference label, covering Quran and all six accepted hadith collections.
for(let i=0;i<700;i++){
  const surah=1+(i%114), ayah=1+(Math.floor(i/114)%getSurahMeta(surah).numberOfAyahs);
  const sourceUrl=`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/en.sahih`;
  check(`canonical-quran-${i}`,()=>{
    const result=parseChatSourceMeta({...quran,sourceUrl,reference:` Surah ${surah} (${surah}:${ayah}), record ${i} `});
    assert.ok(result);assert.equal(result.sourceUrl,sourceUrl);assert.equal(result.reference,`Surah ${surah} (${surah}:${ayah}), record ${i}`);
    assert.equal(result.verificationScope,'retrieval-only');
  });
}
const collections=['bukhari','muslim','abudawud','tirmidhi','nasai','ibnmajah'];
for(let i=0;i<700;i++){
  const collection=collections[i%6], number=1+Math.floor(i/6);
  const sourceUrl=`https://sunnah.com/${collection}:${number}`;
  check(`canonical-hadith-${i}`,()=>{
    const result=parseChatSourceMeta({...hadith,sourceUrl,reference:` ${collection} ${number} (${i}) `,hadithGrade:` From source ${i} `});
    assert.ok(result);assert.equal(result.sourceUrl,sourceUrl);assert.equal(result.hadithGrade,`From source ${i}`);
    assert.equal(result.verificationScope,'retrieval-only');
  });
}

// 1,400 hostile link variations with unique query and fragment payloads.
// They must not be allowed to smuggle tracking, redirects or metadata into a
// citation. Tests alternate sources and use unique payloads in every case.
for(let i=0;i<700;i++){
 const base=i%2?quran:hadith;
 const url=`${base.sourceUrl}?redirect=https%3A%2F%2Fevil.example%2F${i}&source=${i}`;
 check(`query-injection-${i}`,()=>assert.equal(parseChatSourceMeta({...base,sourceUrl:url}),undefined));
}
for(let i=0;i<700;i++){
 const base=i%2?hadith:quran;
 const url=`${base.sourceUrl}#${i}-fake-grade-${i.toString(36)}`;
 check(`fragment-tampering-${i}`,()=>assert.equal(parseChatSourceMeta({...base,sourceUrl:url}),undefined));
}

// 1,400 label and provenance boundary cases. 350 lengths for each of four
// contracts, including max-length crossing, whitespace-only inputs, and
// invalid retrieval-scope mutation. Every case exercises a different input.
for(let i=0;i<350;i++){
 const reference=`2:255 ${'x'.repeat(i)}`;
 check(`reference-length-${i}`,()=>{
   const result=parseChatSourceMeta({...quran,reference});
   if(reference.length<=160) assert.equal(result?.reference,reference.trim());
   else assert.equal(result,undefined);
 });
}
for(let i=0;i<350;i++){
 const translation=`T${'y'.repeat(i)}`;
 check(`translation-length-${i}`,()=>{
   const result=parseChatSourceMeta({...quran,translation});
   if(translation.length<=160) assert.equal(result?.translation,translation);
   else assert.equal(result,undefined);
 });
}
for(let i=0;i<350;i++){
 const reference=' '.repeat(i+1);
 check(`blank-reference-${i}`,()=>assert.equal(parseChatSourceMeta({...hadith,reference}),undefined));
}
for(let i=0;i<350;i++){
 const verificationScope=`retrieval-only-${i}`;
 check(`scope-forgery-${i}`,()=>assert.equal(parseChatSourceMeta({...hadith,verificationScope}),undefined));
}
assert.equal(passed,4200);
console.log(`\n${passed}/${passed} source-security stress assertions passed.`);
console.log('Scope: canonical citation metadata, hostile URL modifications, label boundaries, and provenance contracts.');
