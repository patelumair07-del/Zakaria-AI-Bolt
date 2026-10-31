import assert from 'node:assert/strict';
import fs from 'node:fs';
const component = fs.readFileSync('src/components/ChatSection.tsx', 'utf8');
const css = fs.readFileSync('src/styles/global.css', 'utf8');
let passed = 0;
function check(name, condition) { assert.ok(condition, name); passed++; console.log(`PASS ${name}`); }
check('copy action appears only for assistant answers', component.includes('if (message.status === "loading") {') && component.indexOf('if (message.status === "loading") {') < component.indexOf('!isUser && !isError && (') && component.includes('!isUser && !isError && ('));
check('answer copy uses browser clipboard with guarded failure handling', component.includes('navigator.clipboard?.writeText') && component.includes('catch {') && component.includes('setCopyStatus("unavailable")'));
check('source reference and source URL accompany copied sourced answers', component.includes('Source: ${validatedSource.reference}') && component.includes('validatedSource.sourceUrl') && component.includes('parseChatSourceMeta(message.source)'));
check('copy result is announced to assistive technology', component.includes('role="status" aria-live="polite"'));
check('copy feature does not send an export request to a server', !/fetch\s*\(|XMLHttpRequest|sendBeacon/.test(component));
check('copy action is keyboard-operable native button', /<button className="msg-copy-btn" type="button"/.test(component));
check('copy button has visible focus styling', css.includes('.msg-copy-btn:focus-visible'));
console.log(`Chat export smoke test passed: ${passed}/${passed} assertions.`);
