import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/data/pathways.ts', 'utf8');
let passed = 0;
function check(name, condition) {
  assert.ok(condition, name);
  passed++;
  console.log(`PASS ${name}`);
}

check('first-use examples include the five core product pathways', [
  'current prayer and jamaat timetable',
  'Zakaria Madrasah',
  'Rida Boys High School',
  'Six Points of Tabligh',
  'volunteering or community outreach',
].every((phrase) => source.includes(phrase)));
check('live prayer information is framed as a verification route, not an invented answer', /Where can I check the current prayer and jamaat timetable\?/.test(source));
check('changing service availability is directed to enquiry or official confirmation', /prepare an enquiry about Nikah, funeral or Shahada services/.test(source) && /must still be confirmed/.test(source));
check('community prompts avoid requesting unverified phone numbers or current event schedules', !/What is the contact number for Zakaria Masjid/.test(source) && !/What local Tabligh arrangements are confirmed by Zakaria Masjid\?/.test(source));
check('Tabligh and da\'wah remain represented as a distinct pathway', /id: "tabligh-dawah"/.test(source) && /What are the Six Points of Tabligh/.test(source));
check('Qur\'an reference example remains available', /Show me Qur'an 2:255/.test(source));
check('pathway metadata retains all five original pathway identities', ['masjid', 'islamic-learning', 'tabligh-dawah', 'rida', 'community'].every((id) => source.includes(`id: "${id}"`)));
console.log(`First-use prompt smoke test passed: ${passed}/${passed} assertions.`);
