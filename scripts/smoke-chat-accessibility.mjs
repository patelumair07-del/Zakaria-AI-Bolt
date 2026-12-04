import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/components/ChatSection.tsx", import.meta.url), "utf8");
const checks = [];
const check = (name, fn) => checks.push({ name, fn });

check("current conversation is exposed as a named region", () => {
  assert.match(source, /className="v151-conversation" role="region" aria-label="Current conversation"/);
});
check("message history uses a polite live log", () => {
  assert.match(source, /className="chat-messages" role="log" aria-live="polite" aria-label=\{copy\.chatLog\}/);
});
check("chat composer has a programmatic label", () => {
  assert.match(source, /<label htmlFor="chat-input" className="sr-only"/);
  assert.match(source, /id="chat-input"/);
});
check("privacy preflight uses an alert role", () => {
  assert.match(source, /className="chat-privacy-preflight" role="alert"/);
});
check("answer feedback controls are grouped accessibly", () => {
  assert.match(source, /className="answer-feedback" role="group" aria-label="Answer feedback"/);
});
check("answer review panel is a named region", () => {
  assert.match(source, /className="answer-report-panel" role="region" aria-label="Prepare an answer review report"/);
});
check("typing character count is not announced on every keystroke", () => {
  assert.match(source, /<span>\{input\.length\}\/\{MAX_CHAT_MESSAGE_LENGTH\}<\/span>/);
  assert.doesNotMatch(source, /<span aria-live="polite">\{input\.length\}/);
});
let passed = 0;
for (const item of checks) {
  item.fn();
  console.log(`PASS chat accessibility ${++passed}: ${item.name}`);
}
console.log(`Chat accessibility smoke: ${passed}/${checks.length} assertions passed; static source checks only.`);
