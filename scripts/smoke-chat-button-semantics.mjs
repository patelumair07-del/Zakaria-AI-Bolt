import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync('src/components/ChatSection.tsx', 'utf8');
const buttons = [...source.matchAll(/<button\b[\s\S]*?>/g)].map(match => match[0]);
assert.ok(buttons.length >= 10, 'Expected the chat UI to retain its action controls');
const missing = buttons.filter(tag => !/\btype\s*=\s*["'](?:button|submit|reset)["']/.test(tag));
assert.deepEqual(missing, [], 'Every ChatSection button must declare its form behaviour');
for (const className of ['chat-send-btn', 'chat-example-chip', 'msg-retry-btn']) {
  const action = buttons.find(tag => tag.includes(className));
  assert.ok(action, `Expected ${className} action`);
  assert.match(action, /\btype\s*=\s*"button"/);
}
console.log('PASS all ChatSection buttons declare explicit type');
console.log('PASS send, example and retry actions are non-submit buttons');
console.log('2/2 chat button semantics checks passed.');
