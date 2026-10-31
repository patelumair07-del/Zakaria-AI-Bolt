import assert from 'node:assert/strict';
import fs from 'node:fs';
const component = fs.readFileSync('src/components/ScholarQuestionPrep.tsx', 'utf8');
const app = fs.readFileSync('src/App.tsx', 'utf8');
const css = fs.readFileSync('src/styles/global.css', 'utf8');
let passed = 0;
function check(name, condition) { assert.ok(condition, name); passed++; console.log(`PASS ${name}`); }
check('question preparation component is mounted in the app', app.includes('<ScholarQuestionPrep />'));
check('draft preparation requires a non-empty topic', component.includes('if (!cleanTopic)'));
check('question and context fields have explicit character limits', component.includes('maxLength={QUESTION_LIMIT}') && component.includes('maxLength={CONTEXT_LIMIT}'));
check('privacy note says nothing is submitted or saved', /does not submit or save anything/i.test(component));
check('draft is editable before copying', component.includes('value={draft} onChange={(event) => setDraft(event.target.value)}'));
check('clipboard copy is guarded and reports local-only outcome', component.includes('navigator.clipboard?.writeText') && component.includes('Nothing was sent to a scholar'));
check('no network or persistent-storage submission is implemented', !/fetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|supabase/i.test(component));
check('status feedback and visible focus styling are present', component.includes('role="status" aria-live="polite"') && css.includes('.scholar-prep-field textarea:focus-visible'));
console.log(`Scholar question prep smoke test passed: ${passed}/${passed} assertions.`);
