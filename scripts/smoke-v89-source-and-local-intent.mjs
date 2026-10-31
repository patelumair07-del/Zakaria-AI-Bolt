/** Dependency-free behaviour tests for source-first safety and local-source relevance. */
import assert from 'node:assert/strict';
import { hasMixedNumberedScriptureRequest, needsExactSourceInsteadOfGeneratedQuote, fixedSourceReferenceRequestAnswer } from '../supabase/functions/_shared/source-request-gate.ts';
import { classifyLiveZakariaQuery, fetchLiveZakariaContext } from '../supabase/functions/_shared/official-live-data.ts';
import { parseNumericQuranReference } from '../supabase/functions/_shared/quran-reference.ts';
import { inspectQuranReferenceIssue } from '../supabase/functions/_shared/quran-answer-integrity.ts';

const VALID = (surah, ayah) => Number.isInteger(surah) && Number.isInteger(ayah) && surah>=1 && surah<=114 && ayah>=1 && ayah<= (surah===2?286:surah===114?6:200);
let passed=0;
function equal(a,b,why){assert.equal(a,b,why);passed++;}
function truthy(a,why){assert.ok(a,why);passed++;}
for (const question of [
  'Show Quran 2:255 and Sahih Bukhari 1',
  'Explain Quran 2:255 and Sahih Muslim 4',
  'Please find Bukhari 1 and Surah 2 verse 255',
  'Show Quran 2:999 and Muslim 1',
  'Surah 114 verse 7 and Sahih Muslim 1',
  'Quote 2:255 and hadith 12',
  'Bukhari 1 and ayah 255 of surah 2',
]) equal(hasMixedNumberedScriptureRequest(question, VALID),true,`mixed source refs blocked: ${question}`);
for (const question of [
  'Sahih Bukhari 1',
  'Show Quran 2:255',
  'Explain the purpose of Salah in Islam',
  'Does Bukhari use numbered hadith?',
  'What happened today at 3:15 PM? Hadith discussion',
  'What did Muslim scholars say about Qur’an interpretation?',
]) equal(hasMixedNumberedScriptureRequest(question, VALID),false,`single/no numbered source allowed: ${question}`);
for (const [question,kind] of [
  ['Quote a hadith about kindness','hadith'],
  ['Find me an authentic hadith about generosity','hadith'],
  ['Give me a hadith regarding prayer','hadith'],
  ['Share some hadith about charity','hadith'],
  ['Please quote a Quran verse about patience','quran'],
  ['Show me an ayah about charity','quran'],
  ['Give me an exact Qur’an verse about fasting','quran'],
]) equal(needsExactSourceInsteadOfGeneratedQuote(question),kind,`topic-only quotation: ${question}`);
for (const question of [
  'Explain why we pray',
  'What is a hadith?',
  'How does Islam teach patience?',
  'What is the difference between hadith and sunnah?',
  'Why is learning Qur’an important?',
]) equal(needsExactSourceInsteadOfGeneratedQuote(question),null,`general teaching not denied: ${question}`);
truthy(fixedSourceReferenceRequestAnswer('quran').includes('one exact Qur'), 'Qur’an refusal gives a usable next step');
truthy(fixedSourceReferenceRequestAnswer('hadith').includes('supported collection'), 'Hadith refusal gives a usable next step');
for(const [question,kind] of [
  ['What time is Fajr?','prayer'],
  ['What are prayer times today?','prayer'],
  ['When is the Zakaria Jumuah jamaat?','prayer'],
  ['Can I check the Maghrib timing?','prayer'],
  ['زکریا مسجد میں فجر کی جماعت کا وقت کیا ہے؟','prayer'],
  ['What events are coming up?','events'],
  ['Are there Zakaria Masjid classes?','events'],
  ['What announcements are coming this week?','events'],
  ['What is on at the mosque today?','events'],
]) equal(classifyLiveZakariaQuery(question),kind,`live query relevant: ${question}`);
for(const question of [
  'What is Fajr prayer?',
  'Why is Fajr important?',
  'How to perform Fajr prayer?',
  'What does Maghrib mean?',
  'Tell me about the events of the Hijrah',
  'What happened in the battle of Badr?',
  'Explain events of the Prophet’s seerah',
  'How does Allah reward charity today?',
  'Why should Muslims pray today?',
  'Are there events in Islamic history worth studying?',
  'What is the meaning of community?',
]) equal(classifyLiveZakariaQuery(question),null,`general religious lesson never triggers local scraping: ${question}`);
// Actual exported fetch method: no calls at all for unrelated learning questions.
const oldFetch=globalThis.fetch;
let calls=0;
try {
  globalThis.fetch=async()=>{calls++;throw new Error('Should not access mosque site for conceptual request');};
  for(const question of ['What is Fajr prayer?','Why is Fajr important?','Tell me about the events of the Hijrah','What happened today in Islamic history?']) {
    equal(await fetchLiveZakariaContext(question,new Date('2026-10-29T09:00:00Z')),'',`no live context for ${question}`);
  }
  equal(calls,0,'no irrelevant upstream calls for four conceptual requests');
} finally {globalThis.fetch=oldFetch;}
// Keep numeric references untouched to prevent parser drift during routing work.
equal(parseNumericQuranReference('Explain Quran 2:255',VALID)?.ayah,255,'existing numeric reference parser retained');
equal(inspectQuranReferenceIssue('Quran 2:999',VALID),'invalid','existing invalid Qur’an guard retained');
console.log(`v89 source-routing and live-query behavioural tests passed: ${passed}/${passed} checks`);
