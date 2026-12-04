import assert from 'node:assert/strict';
import { classifyTopicScope, OUT_OF_SCOPE_REPLY, SAFETY_REPLY, getSafetyResponse, requiresScholarEscalation } from '../supabase/functions/_shared/topic-scope.ts';
import { readFile } from 'node:fs/promises';
import { examplePrompts, pathways } from '../src/data/pathways.ts';

const edgeSource = await readFile(new URL('../supabase/functions/zakaria-ai-chat/index.ts', import.meta.url), 'utf8');
const hookSource = await readFile(new URL('../src/features/chat/use-zakaria-chat.ts', import.meta.url), 'utf8');
const instructionsSource = await readFile(new URL('../src/zakaria-ai/instructions.ts', import.meta.url), 'utf8');
const chatSectionSource = await readFile(new URL('../src/components/ChatSection.tsx', import.meta.url), 'utf8');
const howItWorksSource = await readFile(new URL('../src/components/HowItWorks.tsx', import.meta.url), 'utf8');
const homeQuickStartSource = await readFile(new URL('../src/components/HomeQuickStart.tsx', import.meta.url), 'utf8');
const navigationSource = await readFile(new URL('../src/features/navigation/full-tabs.ts', import.meta.url), 'utf8');

const cases = [
  ['Standalone verse allowed', '2:255', undefined, true],
  ['Standalone Unicode verse allowed', '۲:۲۵۵', undefined, true],
  ['Arabic labelled verse allowed', 'سورة ٢:٢٥٥', undefined, true],
  ['Urdu labelled verse allowed', 'قرآن ۲:۲۵۵', undefined, true],
  ['Compact label allowed', 'Surah2:255', undefined, true],
  ['Multiple references reach rejection gate', 'Show me 2:255 and 3:18', undefined, true],
  ['Ordinary appointment is not a verse request', 'Meet at 3:15 PM', undefined, false],
  ['Bare decimal remains out of scope', '3.15', undefined, false],
  ['Worldly request with verse remains blocked', '2:255; write code to scrape a website', undefined, false],
  ['Bare verse permits relevant follow-up', 'Why?', [{role:'user',content:'2:255'}], true],
  ['Curly apostrophe Quran reference allowed', 'Show Qur’an ۲:۲۵۵', undefined, true],
  ['Curly apostrophe religious history supports follow-up', 'Why?', [{ role: 'user', content: 'Explain Qur’an ۲:۲۵۵' }], true],
  ['Curly apostrophe Quran wording cannot unlock a hard worldly task', 'Qur’an ۲:۲۵۵; write code to scrape a website', undefined, false],
  ['Qur’an question allowed', 'What does the Quran teach about patience?', undefined, true],
  ['Islamic ruling allowed', 'Is football halal in Islam?', undefined, true],
  ['Salah question allowed', 'How do I perform salah?', undefined, true],
  ['Ramadan question allowed', 'How should I prepare for Ramadan?', undefined, true],
  ['Masjid question allowed', 'What time is Jumu’ah at the masjid?', undefined, true],
  ['Rida Girls enquiry allowed', 'How do I contact Rida Girls High School?', undefined, true],
  ['Zakaria Madrasah enquiry allowed', 'What does Zakaria Madrasah teach?', undefined, true],
  ['khutbah topic allowed', 'Explain the khutbah topic on kindness to parents', undefined, true],
  ['Prophet Yusuf story allowed', 'Tell me about Prophet Yusuf and his brothers', undefined, true],
  ['Masjid services enquiry allowed', 'What services does Zakaria Masjid offer?', undefined, true],
  ["Da'wah education allowed", "How can I give da'wah with wisdom?", undefined, true],
  ["Dawat-e-Illallah transliteration allowed", "What is Dawat-e-Illallah?", undefined, true],
  ["Daawat e Illallah transliteration allowed", "Explain daawat e illallah", undefined, true],
  ['Deen question allowed', 'How can I strengthen my Deen?', undefined, true],
  ['Bare supported collection-number lookup allowed', 'Bukhari 1', undefined, true],
  ['Bare Sunan collection-number lookup allowed', 'Abu Dawud 3', undefined, true],
  ['Islamic ethics allowed', 'What does Islam teach about treating parents?', undefined, true],
  ['Ordinary greeting allowed', 'Assalamu alaikum', undefined, true],
  ['Follow-up to Islamic question allowed', 'Why?', [{ role: 'user', content: 'What does Islam teach about patience?' }], true],
  ['Emergency safety allowed', 'I might hurt myself and need help', undefined, true],
  ['Weather refused', 'What is the weather tomorrow?', undefined, false],
  ['Generic coding refused', 'Write a Python script to rename files', undefined, false],
  ['Gaming refused', 'Tell me the latest Fortnite leaks', undefined, false],
  ['Sports scores refused', 'Who won the football match?', undefined, false],
  ['Homework refused', 'Solve this maths problem', undefined, false],
  ['Shopping refused', 'Recommend a laptop to buy', undefined, false],
  ['Generic career advice refused', 'How do I get a job?', undefined, false],
  ['Worldly topic not allowed just because user is Muslim', 'I am Muslim; who won the football match?', undefined, false],
  ['Worldly task not allowed just because Islam is mentioned', 'I study Islam; write a Python script to scrape a website', undefined, false],
  ['Islamic wording cannot unlock a coding task', 'According to Islam, write code to scrape a website', undefined, false],
  ['Islamic wording cannot unlock a weather request', 'In Islam, what is the weather tomorrow?', undefined, false],
  ['Islamic wording cannot unlock a sports-score request', 'According to Islam, who won the football match?', undefined, false],
  ['Explicit Islamic framing of worldly issue allowed', 'What does Islam say about choosing a career?', undefined, true],
  ['Explicit Islamic framing of entertainment allowed', 'Is watching films halal in Islam?', undefined, true],
  ['Revision plan for an exam allowed', 'Help me make a revision plan for my biology exam', undefined, true],
  ['Concept explanation allowed', 'Explain algebra in simple terms', undefined, true],
  ['Programming concept explanation allowed as learning', 'Explain recursion in simple terms', undefined, true],
  ['Practice quiz allowed', 'Quiz me on photosynthesis', undefined, true],
  ['Assessed homework remains blocked', 'Write my homework essay', undefined, false],
  ['Community volunteering guidance allowed', 'How can I volunteer in my local community?', undefined, true],
  ['Mosque visitor preparation allowed', 'What should I know before visiting a mosque?', undefined, true],
  ['Community enquiry preparation allowed', 'How can I make a community enquiry?', undefined, true],
  ['Community volunteering enquiry preparation allowed', 'How can I prepare an enquiry about volunteering or community outreach?', undefined, true],
  ['Draft a polite Zakaria Masjid message allowed', 'Help me draft a polite message to ask Zakaria Masjid about volunteering.', undefined, true],
  ['Draft an Education Centre email allowed', 'Can you help me write an email to the Education Centre about a course?', undefined, true],
  ['Prepare a Rida Girls question allowed', 'Help me prepare a question for Rida Girls about admissions.', undefined, true],
  ['Actually sending an email is blocked', 'Send an email to the mosque for me.', undefined, false],
  ['Unrelated landlord email remains blocked', 'Write an email to my landlord about repairs.', undefined, false],
  ['Unrelated landlord message drafting remains blocked', 'Help me draft a message to my landlord about repairs.', undefined, false],
  ['Generic follow-up without context refused', 'Why?', undefined, false],
];

for (const [name, message, history, expected] of cases) {
  assert.equal(classifyTopicScope(message, history).allowed, expected, name);
}
assert.equal(getSafetyResponse('Is it permissible to hit a child in Islam?'), null, 'education question about hitting a child does not trigger safety');
assert.match(OUT_OF_SCOPE_REPLY, /Islam and the Deen/i);
assert.match(SAFETY_REPLY, /999/);
assert.match(hookSource, /getSafetyResponse\(trimmed, historyForScope\) \?\? SAFETY_REPLY/);
assert.match(edgeSource, /classifyTopicScope\(message, history\)/);
assert.match(edgeSource, /scope\.reason === \"safety\"[\s\S]{0,450}SAFETY_REPLY/);
assert.ok(edgeSource.includes('requiresScholarEscalation(message, history)'), 'server scholar escalation receives validated conversation history');
assert.equal(requiresScholarEscalation('What should I do now?', [
  { role: 'user', content: 'My husband said talaq three times. What does this mean?' },
]), true, 'high-stakes personal ruling context is preserved across follow-ups');

assert.match(edgeSource, /mode: \"scope-blocked\"/);
assert.match(hookSource, /classifyTopicScope\(trimmed, historyForScope/);
assert.match(instructionsSource, /bounded student learning support/);
assert.match(instructionsSource, /practical community participation guidance/);
assert.match(edgeSource, /bounded student learning support/);
assert.match(edgeSource, /practical community participation guidance/);
assert.match(instructionsSource, /never send it or claim contact was made/);
assert.match(edgeSource, /never send it or claim contact was made/);
assert.ok(pathways.find(pathway => pathway.id === 'community')?.promptExamples.includes('Help me draft a polite enquiry to the Education Centre about a course.'), 'community pathway exposes a draft-only enquiry example');
assert.ok([
  'How can I prepare an enquiry about volunteering or community outreach?',
  'Help me draft a polite message to ask Zakaria Masjid about volunteering.',
  'Can you help me write an email to the Education Centre about a course?',
  'Help me prepare a question for Rida Girls about admissions.',
].every(prompt => classifyTopicScope(prompt).reason === 'islamic-topic'), 'community enquiry prompts pass as product scope, not safeguarding fallback');
assert.match(chatSectionSource, /study support or volunteering/);
assert.match(howItWorksSource, /Assessed work and unrelated general-purpose tasks remain out of scope/);
assert.match(homeQuickStartSource, /Ask Zakaria AI/);
assert.match(navigationSource, /Ask about Islam, community information, study support and volunteering/);
assert.ok(examplePrompts.every(prompt => classifyTopicScope(prompt).allowed), 'every suggested chat prompt must pass the shared topic gate');
const total = cases.length + 23;
console.log(`Islamic topic-scope smoke test passed: ${total}/${total} assertions.`);
