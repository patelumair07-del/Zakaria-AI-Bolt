import assert from 'node:assert/strict';
import { VERIFIED_ZAKARIA_KNOWLEDGE } from '../supabase/functions/_shared/zakaria-knowledge.ts';
import { classifyTopicScope } from '../supabase/functions/_shared/topic-scope.ts';
import { readFile } from 'node:fs/promises';

const edgeSource = await readFile(new URL('../supabase/functions/zakaria-ai-chat/index.ts', import.meta.url), 'utf8');
const demoSource = await readFile(new URL('../src/zakaria-ai/provider/demo.ts', import.meta.url), 'utf8');
const pathwaySource = await readFile(new URL('../src/data/pathways.ts', import.meta.url), 'utf8');
const records = VERIFIED_ZAKARIA_KNOWLEDGE;
const byId = (id) => records.find((record) => record.id === id);
let assertions = 0;
function check(condition, message) {
  assert.ok(condition, message);
  assertions += 1;
  console.log(`PASS ${message}`);
}

for (const id of [
  'rida-boys-high-school-profile',
  'rida-girls-high-school-profile',
  'rida-early-years-nursery-profile',
  'zakaria-madrasah-learning-pathways',
  'zakaria-send-madrasah-enquiry',
  'zakaria-sanatain-adult-islamic-education',
  'zakaria-education-centre-overview',
  'tabligh-dawah-quran-guidance',
  'tabligh-six-points-overview',
  'tabligh-six-point-imaan-kalimah',
  'tabligh-six-point-salah',
  'tabligh-six-point-ilm-dhikr',
  'tabligh-six-point-ikram-muslimeen',
  'tabligh-six-point-ikhlas-niyyah',
  'tabligh-six-point-dawah-tabligh',
  'tabligh-five-masjid-amaals-overview',
  'tabligh-five-amaal-monthly-jamaat',
  'tabligh-five-amaal-weekly-gasht',
  'tabligh-five-amaal-daily-taleem',
  'tabligh-five-amaal-daily-dawah',
  'tabligh-five-amaal-daily-mashwara',
  'tabligh-dawah-speech-and-character',
  'tabligh-hadith-convey-knowledge-carefully',
  'zakaria-tabligh-local-arrangements',
]) {
  check(Boolean(byId(id)), `shared knowledge includes ${id}`);
}

for (const record of records) {
  check(Boolean(record.title.trim() && record.content.trim() && record.sourceTitle.trim()), `${record.id} has title, content and source title`);
  check(Boolean(record.sourceReference && (record.sourceReference.kind === 'url' ? /^https:\/\//.test(record.sourceReference.url) : record.sourceReference.reference.trim())), `${record.id} has a valid source reference`);
}

check(byId('rida-boys-high-school-profile').sourceReference.url === 'https://rbhs.org.uk/' && byId('rida-boys-high-school-profile').provenance === 'official-rida', 'Rida Boys points to its own official school site and provenance');
check(byId('rida-girls-high-school-profile').sourceReference.url === 'https://rghs.org.uk/' && byId('rida-girls-high-school-profile').provenance === 'official-rida', 'Rida Girls points to its own official school site and provenance');
check(byId('rida-early-years-nursery-profile').sourceReference.url === 'https://ridanursery.org.uk/' && byId('rida-early-years-nursery-profile').provenance === 'official-rida', 'Rida Nursery points to its own official site and provenance');
check(byId('tabligh-dawah-quran-guidance').sourceReference.reference.includes('Qur\'an 16:125'), 'da\'wah summary identifies primary Qur\'an references');
check(['tabligh-six-point-imaan-kalimah','tabligh-six-point-salah','tabligh-six-point-ilm-dhikr','tabligh-six-point-ikram-muslimeen','tabligh-six-point-ikhlas-niyyah','tabligh-six-point-dawah-tabligh'].every((id) => byId(id).category === 'tabligh'), 'all six points have separate Tabligh learning records');
check(['tabligh-five-amaal-monthly-jamaat','tabligh-five-amaal-weekly-gasht','tabligh-five-amaal-daily-taleem','tabligh-five-amaal-daily-dawah','tabligh-five-amaal-daily-mashwara'].every((id) => byId(id).category === 'tabligh'), 'all five Masjid Amaal items have separate learning records');
check(byId('tabligh-five-masjid-amaals-overview').content.includes('not, by themselves, universally obligatory'), 'Five Amaal items are not presented as universal obligations');
check(byId('tabligh-five-amaal-daily-dawah').content.includes('not a universally binding Islamic ruling'), '2.5-hour programme target is not treated as universal fard');
check(byId('tabligh-five-amaal-weekly-gasht').content.includes('accept refusal immediately'), 'gasht guidance protects consent and privacy');
check(byId('tabligh-six-point-ikram-muslimeen').content.includes('not permission to ignore wrongdoing'), 'Ikram guidance does not override safeguarding');
check(byId('tabligh-six-points-overview').content.includes('not the Five Pillars of Islam'), 'Six Points correctly distinguished from Five Pillars');
check(byId('tabligh-hadith-convey-knowledge-carefully').content.includes('Hadith numbering can vary by edition'), 'hadith summary warns numbering may vary');
check(byId('zakaria-send-madrasah-enquiry').content.includes('confirm whether the provision is currently running'), 'SEND record does not promise current availability');
check(byId('rida-girls-high-school-profile').content.includes('current places are not guaranteed'), 'Rida profile does not promise admission');
check(edgeSource.includes('doc.sourceReference?.kind === "text"'), 'Edge context safely formats text-only primary-source references');
check(demoSource.includes('Imaan/Kalimah (faith), Salah (prayer), Ilm and Dhikr'), 'demo fallback explains all Six Points');
check(demoSource.includes('monthly three-day jamaat; weekly Umumi Gasht'), 'demo fallback explains the Five Masjid Amaal practices');
check(demoSource.indexOf('six points') < demoSource.indexOf('tabligh", "dawah'), 'specific Tabligh learning answers precede the generic Tabligh fallback');
check(pathwaySource.includes('What are the Six Points of Tabligh?') && pathwaySource.includes("What are the Five Masjid A'maals?"), 'home/pathway prompts expose both Tabligh learning topics');
check(classifyTopicScope('How do I contact Rida Girls High School?').allowed, 'Rida enquiry is in scope');
check(classifyTopicScope('What does Zakaria Madrasah teach?').allowed, 'Madrasah education enquiry is in scope');
check(classifyTopicScope('What services does Zakaria Masjid offer?').allowed, 'Masjid services enquiry is in scope');
check(classifyTopicScope('How can I give da\'wah with wisdom?').allowed, 'da\'wah learning question is in scope');
check(!classifyTopicScope('According to Islam, who won the football match?').allowed, 'Islamic wording cannot unlock a general sports-score request');

console.log(`Zakaria knowledge smoke test passed: ${assertions}/${assertions} assertions.`);
