import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/components/GuidedStart.tsx", import.meta.url), "utf8");
const checks = [];
const check = (name, fn) => checks.push({ name, fn });

check("guided-start disclosure controls a stable target id", () => {
  assert.match(source, /aria-controls="zd-guide-controls"/);
  assert.match(source, /<div id="zd-guide-controls" hidden=\{!expanded\}>/);
});
check("guided-start target remains mounted while collapsed", () => {
  assert.doesNotMatch(source, /\{expanded && \(/);
});
check("guided-start disclosure exposes its expanded state", () => {
  assert.match(source, /aria-expanded=\{expanded\}/);
});
check("role and goal selectors have explicit associated labels", () => {
  assert.match(source, /htmlFor="zd-guide-role"/);
  assert.match(source, /id="zd-guide-role"/);
  assert.match(source, /htmlFor="zd-guide-goal"/);
  assert.match(source, /id="zd-guide-goal"/);
});
check("recommendation heading announces changed suggestions politely", () => {
  assert.match(source, /className="zd-guide-results-title" aria-live="polite" aria-atomic="true"/);
});
check("all recommendation navigation actions are explicit non-submit buttons", () => {
  assert.match(source, /<button type="button" onClick=\{\(\) => onNavigate\(item\.page\)\}>/);
});
let passed = 0;
for (const item of checks) {
  item.fn();
  console.log(`PASS guided-start accessibility ${++passed}: ${item.name}`);
}
console.log(`Guided-start accessibility smoke: ${passed}/${checks.length} assertions passed; static source checks only.`);
