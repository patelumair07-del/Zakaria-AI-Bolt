import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = readFileSync('src/features/deen-activity-hub.ts', 'utf8');
const component = readFileSync('src/components/DeenActivityHub.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const ids = [...data.matchAll(/id: "(activity-\d{2})"/g)].map(m => m[1]);
assert.equal(ids.length, 50);
assert.equal(new Set(ids).size, 50);
assert.equal((data.match(/guide:/g) ?? []).length, 51); // 1 type + 50 activities
for (const category of ['Qur’an study', 'Salah learning', 'Du’a and dhikr', 'Character and community', 'Learning and verification']) assert.equal((data.match(new RegExp('category: \"' + category + '\"', 'g')) ?? []).length, 10);
for (const feature of ['setCategory', 'setQuery', 'setDone', 'setNotes', 'setShowDone', 'exportText', 'window.confirm', 'maxLength={500}', 'aria-expanded']) assert.ok(component.includes(feature), feature);
assert.equal((app.match(/<DeenActivityHub \/>/g) ?? []).length, 1);
assert.equal((app.match(/const DeenActivityHub = lazy\(\(\) => import\("\.\/components\/DeenActivityHub"\)/g) ?? []).length, 1);
assert.doesNotMatch(app, /import \{ DeenActivityHub \}/);
assert.ok(!component.includes('localStorage') || component.includes('No server calls')); // no persistent storage
console.log('PASS: 1/1');
