/** v88: behavioural tests for Quran request routing and fail-closed boundaries. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SURAHS } from '../src/zakaria-ai/quran/surahs.ts';
import { parseNumericQuranReference } from '../supabase/functions/_shared/quran-reference.ts';
import { inspectQuranReferenceIssue, wantsExactEnglishTranslation, formatDirectQuranTranslation, asksForUnsupportedQuranFormat, hasUnsupportedQuranQuotation } from '../supabase/functions/_shared/quran-answer-integrity.ts';

const ayahs = new Map(SURAHS.map(x=>[x.number,x.numberOfAyahs]));
const valid = (s,a) => Number.isSafeInteger(s) && Number.isSafeInteger(a) && s>=1 && s<=114 && a>=1 && a<=ayahs.get(s);
let count=0;
function eq(actual,expected,label){assert.deepEqual(actual,expected,label);count++}
function ok(actual,label){assert.ok(actual,label);count++}
const r=(s,a)=>({surah:s,ayah:a});
for (const [input,expect] of [
  ['2:255',r(2,255)],['Surah 2 verse 255',r(2,255)],['Surah 2:255',r(2,255)],
  ['Quote ayah 255 of surah 2',r(2,255)],['show verse 1 in surah 114',r(114,1)],
  ['verse 286 from Surah 2',r(2,286)],['Please give me ayah 7 of surah 1',r(1,7)],
  ['At 3:15 PM for Quran class',null],['Surah 1 verse 8',null],
  ['2:287',null],['114:7',null],['verse 7 of surah 114',null],
  ['Surah 999 verse 1',null],['ayah 0 of Surah 2',null],
]) eq(parseNumericQuranReference(input,valid),expect,`Parser: ${input}`);
for(const [input,expect] of [
  ['Surah 2 verse 287','invalid'],['Surah 2:999','invalid'],['Surah 0:1','invalid'],['Quran 115:1','invalid'],
  ['114:7','invalid'],['2:0','invalid'],['ayah 999 of surah 2','invalid'],['verse 8 of Surah 1','invalid'],
  ['Surah 2 verse 255 and Surah 2 verse 999','invalid'],['Surah 1 verse 7 and Surah 2:287','invalid'],
  ['Quran 2:2560','invalid'],['Surah 1 verse 7777','invalid'],
  ['2:255 and 2:256','multiple'],['Surah 2 verse 255 and 3:18','multiple'],
  ['Verse 1 of Surah 1 and ayah 2 of Surah 1','multiple'],['2:255 and Quran 3:18','multiple'],
  ['Surah 1:1 and Surah 1 verse 1',null],['Explain Quran 2:255',null],['2:255',null],
  ['What time is iftar at 6:45?',null],['Prayer is at 3:15 PM today',null],
  ['We have a Qur’an lesson at 3:15 PM',null],['This ayah is about patience, not 4:30 PM',null],
  ['Book 2:255',null],['What is the ratio 2:255?',null],['2:255 and 3:15 PM',null],
]) eq(inspectQuranReferenceIssue(input,valid),expect,`Integrity: ${input}`);
for(const [input,expect] of [
  ['Show me 2:255',true],['quote Quran 2:255',true],['2:255',true],
  ['Surah 2 verse 255',true],['Quran 2:255',true],['Please give the English translation of 2:255',true],
  ['What does the Quran 2:255 say?',true],['Read 2:255',true],
  ['Explain 2:255',false],['What does 2:255 mean?',false],['Tafsir of 2:255',false],
  ['Arabic of 2:255',false],['Transliteration of 2:255',false],['Recite 2:255',false],
  ['Compare 2:255 with 3:18',false],['How does 2:255 apply to my marriage?',false],
  ['2:255 for a fatwa',false],['Why is 2:255 revealed?',false],
]) eq(wantsExactEnglishTranslation(input),expect,`Direct source decision: ${input}`);
for (const [input,expect] of [
  ['Give Arabic of 2:255',true],['Recite Quran 2:255',true],['Play me verse 2:255',true],
  ['Transliteration of Surah 2 verse 255',true],['Listen to the ayah 2:255',true],
  ['Show English translation of 2:255',false],['Explain 2:255',false],
  ['What is tajweed?',false],['Show me 2:255',false],
]) eq(asksForUnsupportedQuranFormat(input),expect,`Unsupported source format: ${input}`);
const genuineText='In the name of Allah, the Entirely Merciful, the Especially Merciful.';
for (const [answer,source,expect] of [
  ['Allah says: “In the name of Allah, the Entirely Merciful”',genuineText,false],
  ['Allah says: “Words that were never retrieved”',genuineText,true],
  ['The Quran states “Words that were never retrieved”',undefined,true],
  ['The verse reads: "In the name of Allah, the Entirely Merciful"',genuineText,false],
  ['The verse reads: "Something invented about the verse"',genuineText,true],
  ['The Prophet taught patience, so be patient.',undefined,false],
  ['We can talk about the Quran in general terms.',undefined,false],
  ['Allah says: “The quoted text was not looked up”',undefined,true],
]) eq(hasUnsupportedQuranQuotation(answer,source),expect,`Quote check: ${answer}`);
const verse={surah:2,ayah:255,surahNameEnglish:'Al-Baqara',englishText:'EXACT SOURCE TEXT: Example translation for offline test.',translationName:'Source Test Edition',sourceUrl:'https://api.alquran.cloud/v1/ayah/2:255/en.sahih'};
const displayed=formatDirectQuranTranslation(verse);
ok(displayed.includes(verse.englishText),'Retrieved text unchanged');
ok(displayed.includes(verse.sourceUrl),'Source URL identified');
ok(displayed.includes(verse.translationName),'Translation edition identified');
ok(displayed.includes('2:255'),'Surah and ayah identified');
ok(displayed.includes('not the Arabic Qur\'an text'),'Translation is not Arabic');
ok(displayed.includes('not') && displayed.includes('tafsir'),'Scholarly limits explained');
ok(!displayed.includes('narrated') && !displayed.includes('Sahih Bukhari'),'No fabricated hadith or source');
const chatUI=readFileSync(new URL('../src/components/ChatSection.tsx',import.meta.url),'utf8');
const examplePrompts=readFileSync(new URL('../src/data/pathways.ts',import.meta.url),'utf8');
ok(chatUI.includes('the app returns the retrieved English translation directly'), 'Chat explains source-first quotation route');
ok(examplePrompts.includes('Show me Qur\'an 2:255'), 'Example chip demonstrates direct source route');
const edge=readFileSync(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url),'utf8');
const before=(a,b)=>{ok(edge.indexOf(a)>=0 && edge.indexOf(b)>=0 && edge.indexOf(a)<edge.indexOf(b),`${a} must precede ${b}`)};
before('if (hasExplicitHadithReference(message))','const referenceIssue = inspectQuranReferenceIssue');
before('const referenceIssue = inspectQuranReferenceIssue','const quranRef = parseQuranRef(message)');
before('if (quranRef && sourceMeta && retrievedVerse && wantsExactEnglishTranslation(message))','const providerKey = Deno.env.get("ZAKARIA_AI_PROVIDER_KEY")');
before('if (!lookupResult.ok)','content: formatDirectQuranTranslation(retrievedVerse)');
before('if (quranRef && asksForUnsupportedQuranFormat(message))','const lookupResult = await lookupQuranVerse');
before('const scanResult = scanCitations','if (hasUnsupportedQuranQuotation(content, retrievedVerse?.englishText))');
ok(edge.includes('mode: "source-unavailable"'),'Fail-closed reply uses explicit non-model mode');
ok(edge.includes('source: sourceMeta'),'Direct translation attaches provenance');
ok(edge.includes('retrievedVerse = lookupResult.verse'),'Only validated retrieved verse may render');
ok(edge.includes('citationFallback = true'),'Existing server citation scanner retained');
ok(edge.includes('if (unverifiedLocalAnswer)'),'Existing source-unavailable local guard retained');
eq(parseNumericQuranReference("Show Qur’an ۲:۲۵۵",valid),r(2,255),"Eastern Arabic-Indic request resolves to correct verse");
eq(parseNumericQuranReference("Show Quran ２：２５５",valid),r(2,255),"Fullwidth notation resolves");
eq(parseNumericQuranReference("At 3:15 PM read Surah ٢:٢٥٥",valid),r(2,255),"Explicit citation takes precedence over an earlier clock");
eq(inspectQuranReferenceIssue("Surah ٢:٩٩٩",valid),"invalid","Impossible Arabic-Indic verse rejected");
eq(inspectQuranReferenceIssue("Qur’an ۲:۲۵۵ and Quran 3:18",valid),"multiple","Mixed numeral references remain ambiguous");
eq(inspectQuranReferenceIssue("Quran lesson at ٣:١٥ PM",valid),null,"Multilingual clock excluded");
eq(wantsExactEnglishTranslation("Qur’an ۲:۲۵۵"),true,"Normalised reference uses exact English retrieval");

eq(parseNumericQuranReference("سورة ٢:٢٥٥",valid),r(2,255),"Arabic label exact lookup");
eq(parseNumericQuranReference("قرآن ۲:۲۵۵",valid),r(2,255),"Urdu label exact lookup");
eq(inspectQuranReferenceIssue("سورة ٢:٩٩٩",valid),"invalid","Arabic invalid reference refused");
eq(inspectQuranReferenceIssue("Show me 2:255 and 3:18",valid),"multiple","Bare mixed display request cannot omit second reference");
eq(inspectQuranReferenceIssue("Show me 000002:0255",valid),"invalid","Overlong padded reference cannot fall through");
eq(wantsExactEnglishTranslation("قرآن ۲:۲۵۵"),true,"Arabic-script label uses English-only source");

console.log(`v88 Quran answer integrity passed: ${count}/${count} checks`);
