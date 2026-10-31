/**
 * 141 named, independently failing property suites:
 * - 114 per-surah Quran boundary suites (4 assertions each)
 * - 27 distinct source-metadata attack suites (3 assertions each)
 * Nothing here verifies translations or scholarly authenticity.
 */
import assert from 'node:assert/strict';
import { SURAHS } from '../src/zakaria-ai/quran/surahs.ts';
import { isValidQuranVerse } from '../src/zakaria-ai/quran/reference-boundary.ts';
import { parseChatSourceMeta, sourceReferenceMatchesUrl } from '../src/features/chat/source-validation.ts';
let suiteCount=0, passed=0;
const eq=(actual,expected,label)=>{assert.deepEqual(actual,expected,label);passed++;};
function runSuite(name, fn) {
  const before=passed;
  try { fn(); if(passed===before) throw Error('suite contains no assertions'); suiteCount++; }
  catch (err) {throw new Error(`v94 suite failed: ${name}: ${err.message}`, {cause:err});}
}
for (const meta of SURAHS) {
  runSuite(`surah-${meta.number}-${meta.englishName}-bounds`,()=>{
    eq(isValidQuranVerse(meta.number,1),true,'first ayah');
    eq(isValidQuranVerse(meta.number,meta.numberOfAyahs),true,'last ayah');
    eq(isValidQuranVerse(meta.number,0),false,'zero ayah');
    eq(isValidQuranVerse(meta.number,meta.numberOfAyahs+1),false,'above last ayah');
  });
}
const attacks = [
  ['lookalike domain', x=>({...x,sourceUrl:x.sourceUrl.replace('api.alquran.cloud','api.alquran.cloud.evil.invalid')})],
  ['not https', x=>({...x,sourceUrl:x.sourceUrl.replace('https:','http:')})],
  ['query tracking', x=>({...x,sourceUrl:x.sourceUrl+'?utm=unsafe'})],
  ['url fragment', x=>({...x,sourceUrl:x.sourceUrl+'#comment'})],
  ['unexpected path', x=>({...x,sourceUrl:x.sourceUrl.replace('/v1/ayah/','/v1/other/')})],
  ['different translation path', x=>({...x,sourceUrl:x.sourceUrl.replace('/en.sahih','/en.fake')})],
  ['wrong source kind', x=>({...x,sourceKind:'hadith'})],
  ['wrong language', x=>({...x,language:'Arabic'})],
  ['wrong retrieval provider', x=>({...x,retrievalProvider:'example.com'})],
  ['fake scholarly verification', x=>({...x,verificationScope:'scholarly-authenticated'})],
  ['empty translation', x=>({...x,translation:''})],
  ['translation object', x=>({...x,translation:{text:'untrusted'}})],
  ['translation too long', x=>({...x,translation:'a'.repeat(161)})],
  ['empty reference', x=>({...x,reference:' '})],
  ['reference too long', x=>({...x,reference:'a'.repeat(161)})],
  ['reference number mismatch', x=>({...x,reference:x.reference.replace(/\d+:\d+/, '999:999')})],
  ['source URL not string', x=>({...x,sourceUrl:42})],
  ['source URL too long', x=>({...x,sourceUrl:'https://a'.padEnd(501,'a')})],
  ['label not string', x=>({...x,reference:{value:'not string'}})],
  ['extra path suffix', x=>({...x,sourceUrl:x.sourceUrl+'/other'})],
  ['host with credentials', x=>({...x,sourceUrl:x.sourceUrl.replace('https://','https://bot:password@')})],
  ['explicit other port', x=>({...x,sourceUrl:x.sourceUrl.replace('.cloud/','.cloud:444/')})],
  ['https trailing space', x=>({...x,sourceUrl:x.sourceUrl+' '})],
  ['wrong TLD', x=>({...x,sourceUrl:x.sourceUrl.replace('.cloud/','.cloud.invalid/')})],
  ['numeric prefix', x=>({...x,sourceUrl:x.sourceUrl.replace('https://','https://7.')})],
  ['embedded path suffix', x=>({...x,sourceUrl:x.sourceUrl.replace('/en.sahih','/en.sahih.json')})],
  ['noncanonical verse ID', x=>({...x,sourceUrl:x.sourceUrl.replace('/v1/ayah/','/v1/ayah/0')})],
];
assert.equal(attacks.length,27);
for(const [index,[label, attack]] of attacks.entries()){
  runSuite(`source-attack-${index+1}-${label}`,()=>{
    const surah=1+(index%114);
    const base={ reference:`Surah ${surah}:1`, sourceUrl:`https://api.alquran.cloud/v1/ayah/${surah}:1/en.sahih`,
      translation:'Synthetic test translation label', sourceKind:'quran-translation',language:'English',retrievalProvider:'alquran.cloud',verificationScope:'retrieval-only'};
    eq(parseChatSourceMeta(base)?.reference,base.reference,'valid reference allowed');
    eq(sourceReferenceMatchesUrl(`Surah ${surah}:2`,base.sourceUrl),false,'mismatched reference denied');
    eq(parseChatSourceMeta(attack(base)),undefined,`reject attack ${label}`);
  });
}
assert.equal(suiteCount,141);
assert.equal(passed,537);
console.log(`v94 141 named independent source-safety suites passed: ${suiteCount}/141`);
console.log(`v94 source-safety suite assertions passed: ${passed}/${passed}`);
