import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const component = readFileSync(new URL('../src/components/DeenLearningGoals.tsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const token of ['maxLength={160}', 'type="checkbox"', 'disabled={!goal.trim()}', 'Reset plan', 'Clear all', 'not uploaded or saved', 'setDone([false, false, false])']) assert.ok(component.includes(token), token);
assert.ok(app.includes('<DeenLearningGoals />'));
console.log('SUITE PASS: 8/8');
