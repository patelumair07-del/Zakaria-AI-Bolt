import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const guide = await readFile(new URL('src/components/VisitorGuide.tsx', root), 'utf8');
const app = await readFile(new URL('src/App.tsx', root), 'utf8');
const css = await readFile(new URL('src/styles/global.css', root), 'utf8');
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check('visitor guide covers six practical visit topics', () => {
  for (const topic of ['Your first visit', 'Prayer and wudu', 'Women and families', 'Accessibility', 'Friday and busy times', 'Parking and getting there']) assert.ok(guide.includes(topic));
});
check('guide clearly distinguishes general etiquette from verified local facts', () => {
  assert.match(guide, /general guidance—not confirmation of Zakaria Masjid’s current facilities/);
  assert.match(guide, /Local details not verified here/);
});
check('parking details are not invented', () => {
  assert.match(guide, /Whether visitor parking is provided/);
  assert.match(guide, /does not confirm parking provision/);
});
check('wudu and prayer-area details are explicitly for confirmation', () => {
  assert.match(guide, /Whether wudu facilities are available to visitors/);
  assert.match(guide, /where the prayer and wudu areas are/);
});
check('women and family arrangements are not promised', () => {
  assert.match(guide, /whether a designated women's prayer area is open/);
  assert.match(guide, /ask the masjid team respectfully/);
});
check('accessibility features are not claimed as existing', () => {
  assert.match(guide, /These facilities are not verified by this guide/);
  assert.match(guide, /Step-free routes, entrance access, accessible toilets/);
});
check('Jumuah times are directed to a current official timetable', () => {
  assert.match(guide, /Use only a current official timetable for local times/);
  assert.match(guide, /The current Jumu'ah time/);
});
check('visitor cards use native details and summary for keyboard-accessible disclosure', () => {
  assert.match(guide, /<details className="visitor-guide-card"/);
  assert.match(guide, /<summary>/);
});
check('guide is wired into the main app', () => {
  assert.match(app, /import \{ VisitorGuide \}/);
  assert.match(app, /<VisitorGuide \/>/);
});
check('guide grid becomes one column on small screens', () => {
  assert.match(css, /@media \(max-width: 560px\)[\s\S]*?\.visitor-guide-grid \{ grid-template-columns: 1fr; \}/);
});

console.log(`\nPASS: ${passed}/10 visitor-guide assertions`);
