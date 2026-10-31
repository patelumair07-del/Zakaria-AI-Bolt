import fs from 'node:fs';
import assert from 'node:assert/strict';

const accessibility = fs.readFileSync('src/components/AccessibilityControls.tsx', 'utf8');
const glossary = fs.readFileSync('src/components/GlossaryText.tsx', 'utf8');
const app = fs.readFileSync('src/App.tsx', 'utf8');
const chat = fs.readFileSync('src/components/ChatSection.tsx', 'utf8');
const css = fs.readFileSync('src/styles/global.css', 'utf8');
let passed = 0;
function check(name, condition) {
  assert.ok(condition, name);
  passed++;
  console.log(`PASS ${name}`);
}

check('accessibility controls are mounted in the app shell', app.includes('<AccessibilityControls />'));
check('text scaling provides normal, large and largest settings', ['normal', 'large', 'largest'].every((x) => accessibility.includes(`"${x}"`)));
check('high contrast control exposes its state accessibly', accessibility.includes('aria-pressed={preferences.highContrast}'));
check('preferences are persisted locally with a guarded storage failure path', accessibility.includes('window.localStorage.setItem') && accessibility.includes('catch'));
check('text scaling is applied through root data attribute styles', accessibility.includes('root.dataset.textScale') && css.includes('html[data-text-scale="largest"] { font-size: 125%; }'));
check('high contrast theme is implemented with a root class', accessibility.includes('a11y-high-contrast') && css.includes('html.a11y-high-contrast'));
check('reduced-motion preference is respected', css.includes('prefers-reduced-motion: reduce'));
check('glossary definitions cover requested Islamic vocabulary', ['halaqah', 'rakah', 'siparah', "mas'alah", "jama'at"].every((x) => glossary.toLowerCase().includes(x)));
check('glossary terms can be opened and closed by keyboard-accessible buttons', glossary.includes('<button') && glossary.includes('aria-expanded={isOpen}') && glossary.includes('onClick'));
check('glossary definitions render as text, not injected HTML', !glossary.includes('dangerouslySetInnerHTML') && glossary.includes('{entry.definition}'));
check('glossary is applied to assistant responses only', chat.includes('<GlossaryText text={formatAssistantHonorifics(message.content)} />'));
check('glossary processing makes no network requests', !/fetch\s*\(|XMLHttpRequest|WebSocket/.test(glossary));
console.log(`Accessibility and glossary smoke test passed: ${passed}/${passed} assertions.`);
