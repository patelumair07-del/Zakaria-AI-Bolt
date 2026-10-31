import assert from 'node:assert/strict';
import { parseChatSourceMeta } from '../src/features/chat/source-validation.ts';

const quran = { reference: 'Surah Al-Baqara (2:255)', translation: 'Saheeh International', sourceUrl: 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih', sourceKind: 'quran-translation', language: 'English', retrievalProvider: 'alquran.cloud', verificationScope: 'retrieval-only' };
const hadith = { reference: 'Sahih al-Bukhari 1', sourceUrl: 'https://sunnah.com/bukhari:1', sourceKind: 'hadith', retrievalProvider: 'sunnah.com', verificationScope: 'retrieval-only', hadithGrade: 'Grade label supplied by source; retrieval-only' };
let passed = 0;
function check(name, fn) {
  try { fn(); } catch (error) { console.error(`FAIL ${name}:`, error); throw error; }
  passed += 1;
  if (passed % 250 === 0) console.log(`Progress: ${passed}/1500 property-matrix checks passed`);
}

// 400 non-allowlisted host + URL-shape combinations.
const hosts = ['evil.example','api.alquran.cloud.evil.example','evil-api.alquran.cloud','api-alquran.cloud','api_alquran.cloud','api%2ealquran.cloud','api.alquran%2ecloud','api.alquran.cloud.','api.alquran.cloud..','api.alquran.cloud.evil','alquran.cloud','www.alquran.cloud','api.alquran.cloud@evil.example','api.alquran.cloud:444','API.alquran.cloud','api.alquran.cloud.localhost','api.alquran.cloud。evil.example','api．alquran．cloud','api.alquran.clou\u0000d','api.alquran.cloud\\evil.example'];
const paths = ['/v1/ayah/2:255/en.sahih','/v1/ayah/2:255/en.sahih/','/v1/ayah/2:255/en.sahih?x=1','/v1/ayah/2:255/en.sahih#x','/v1/ayah/2:255/ar.alafasy','/v1/surah/2','/v1/ayah/2:255/en.pickthall','/v1/ayah/2:255/en.sahih/extra','/v1/ayah/2%3A255/en.sahih','/v1/ayah/2:255%2Fen.sahih','/v1/ayah/02:255/en.sahih','/v1/ayah/2:0255/en.sahih','/v1/ayah/٢:٢٥٥/en.sahih','/v1/ayah/2:255/en.Sahih','/v1/ayah/2:255/en.sahih%00','/v1//ayah/2:255/en.sahih','/v2/ayah/2:255/en.sahih','/v1/ayah/2:255//en.sahih','/v1/ayah/2:255/en.sahih;param','/v1/ayah/2:255/en.sahih%2e'];
for (let h=0; h<20; h++) for (let p=0; p<20; p++) check(`host/${h}/${p}`,()=>assert.equal(parseChatSourceMeta({...quran,sourceUrl:`https://${hosts[h]}${paths[p]}`}),undefined));

// 400 path grammar attacks on the canonical Quran host.
const prefixes = ['v0','v2','V1','V1 ','v1 ',' v1','v01','v1.0','v1;v1','v1%00','v1%2f','v1//','v1/../v1','v1/./v1','v1\u0000','v١','v１','v1\\','version1','api/v1'];
const ids = ['2-255','2_255','2%3A255','+2:255','-2:255','2.0:255','2:255.0','02 :255','2: 255','2::255','2:255:1',':255','2:','2:255x','٢:٢٥٥','2%3a255','2;255','2,255','2%2F255','2:255%00'];
for (let p=0;p<20;p++) for (let i=0;i<20;i++) check(`path-grammar/${p}/${i}`,()=>assert.equal(parseChatSourceMeta({...quran,sourceUrl:`https://api.alquran.cloud/${prefixes[p]}/ayah/${ids[i]}/en.sahih`}),undefined));

// 300 provenance contract mutations, one focused assertion per field/value.
const suffixes = [' ','\t','\n','\r','\u0000','\u200b','\ufeff',';extra','/extra','.extra','-extra','_extra',':extra','=extra','?extra','#extra','%20','%00','\\extra','—extra','–extra','‐extra','／extra','．extra','。extra'];
const wrongTypes = [undefined,null,0,1,-1,false,true,{},[],['expected'],{value:'expected'},()=> 'expected',Symbol('expected'),1n,new Date(),new Map(),new Set(),/expected/,new Uint8Array(),Promise.resolve('expected'),Number.NaN,Number.POSITIVE_INFINITY,new Error('expected'),Object.create(null),['expected','extra']];
for (const [field, expected] of [['sourceKind','quran-translation'],['language','English'],['retrievalProvider','alquran.cloud'],['verificationScope','retrieval-only']]) {
  const invalid=[...suffixes.map(s=>`${expected}${s}`),...suffixes.map(s=>`${s}${expected}`),...wrongTypes].slice(0,75);
  assert.equal(invalid.length,75);
  for(let i=0;i<75;i++) check(`provenance/${field}/${i}`,()=>assert.equal(parseChatSourceMeta({...quran,[field]:invalid[i]}),undefined));
}

// 200 legitimate boundary checks: valid labels are retained and whitespace is trimmed.
for(let length=1;length<=100;length++) check(`reference-boundary/${length}`,()=>{const v=`2:255 ${'R'.repeat(length)}`;const parsed=parseChatSourceMeta({...quran,reference:` ${v} `});assert.equal(parsed?.reference,v);assert.equal(parsed?.sourceUrl,quran.sourceUrl);});
for(let length=1;length<=100;length++) check(`translation-boundary/${length}`,()=>{const v='T'.repeat(length);const parsed=parseChatSourceMeta({...quran,translation:` ${v} `});assert.equal(parsed?.translation,v);assert.equal(parsed?.verificationScope,'retrieval-only');});

// 200 hadith checks: malformed URL paths and required provenance fields.
const badHadithPaths=['/bukhari:0','/bukhari:01','/bukhari:1000000','/Bukhari:1','/bukhari:1/','/bukhari:1?x=1','/bukhari:1#x','/bukhari%3A1','/bukhari:1/extra','/bukhari:1.0','/bukhari:+1','/bukhari:-1','/bukhari:1;extra','/bukhari:١','/bukhari:１２','/quran:1','/riyadussalihin:1','/bukhari:','/bukhari:1234567','//bukhari:1','/muslim:0','/muslim:01','/muslim:1000000','/Muslim:1','/muslim:1/','/muslim:1?x=1','/muslim:1#x','/muslim%3A1','/muslim:1/extra','/muslim:1.0','/abudawud:0','/abudawud:01','/tirmidhi:1000000','/nasai:1/','/ibnmajah:1?x=1','/bukhari%2f:1','/bukhari:1%00','/bukhari：1','/bukhari:１','/bukhari:000001'];
for(let i=0;i<100;i++){const path=badHadithPaths[i%badHadithPaths.length];const sourceUrl=`https://sunnah.com${path}${i>=badHadithPaths.length?`?case=${i}`:''}`;check(`hadith-path/${i}`,()=>assert.equal(parseChatSourceMeta({...hadith,sourceUrl}),undefined));}
const hadithMutations=[
 ['sourceKind',['Hadith','HADITH',' hadith','hadith ','hadith\n','quran-translation',null,{},[],false]],
 ['retrievalProvider',['Sunnah.com','SUNNAH.COM','sunnah.com ',' sunnah.com','sunnah.com.evil','evil.example',null,{},[],false]],
 ['verificationScope',['verified','scholarly-verified','authenticated','retrieval','retrieval-only ',' retrieval-only',null,{},[],false]],
 ['reference',['',' ','\t','\n',0,1,null,{},[],false]],
 ['sourceUrl',['',' ','not-url','javascript:alert(1)','https://evil.example/bukhari:1',null,{},[],false,0]],
];
for(const [field,values] of hadithMutations) for(let i=0;i<20;i++){const mutation=values[i%values.length];check(`hadith-metadata/${field}/${i}`,()=>assert.equal(parseChatSourceMeta({...hadith,[field]:mutation}),undefined));}

assert.equal(passed,1500,'Expected exactly 1500 new property-matrix checks');
console.log(`\n${passed}/${passed} source-validation property-matrix assertions passed.`);
