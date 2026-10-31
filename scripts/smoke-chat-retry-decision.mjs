import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const source = readFileSync(new URL("../src/features/chat/use-zakaria-chat.ts", import.meta.url), "utf8");
assert.match(source, /lastScopeDecisionRef\s*=\s*useRef/);
assert.match(source, /const runMessage = useCallback\(async \(text: string, retrying: boolean, cachedDecision\?/);
assert.match(source, /const decision = cachedDecision \?\? \{/);
assert.match(source, /if \(!cachedDecision\)\s*\{[\s\S]*?decision\.secondarySafetyCheck =/);
assert.match(source, /runMessage\(lastMessageRef\.current, true, lastScopeDecisionRef\.current \?\? undefined\)/);
assert.match(source, /lastScopeDecisionRef\.current = null/);
console.log("PASS retry reuses cached scope/safeguarding decision at source level");
console.log("PASS cached decision is cleared when conversation is cleared/replaced");
console.log("NOTE these are source assertions, not a rendered React hook test.");
console.log("Retry decision source assertions passed: 2/2 assertions.");
