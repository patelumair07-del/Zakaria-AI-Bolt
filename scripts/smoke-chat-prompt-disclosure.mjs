import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const chat = readFileSync("src/components/ChatSection.tsx", "utf8");
const prompts = readFileSync("src/data/pathways.ts", "utf8");
const styles = readFileSync("src/styles/global.css", "utf8");
const checks = [
  ["chat keeps a short set of first-use prompts visible", () => assert.match(chat, /examplePrompts\.slice\(0, 4\)/)],
  ["remaining prompts are available in a native disclosure", () => assert.match(chat, /<details className="chat-more-examples">[\s\S]*?examplePrompts\.slice\(4\)/)],
  ["the prompt disclosure is collapsed by default", () => assert.match(chat, /<details className="chat-more-examples">/) && !/<details className="chat-more-examples"[^>]*\bopen/.test(chat)],
  ["the disclosure tells users how many prompts are hidden", () => assert.match(chat, /Show \{examplePrompts\.length - 4\} more example questions/)],
  ["all twelve prompts remain in the canonical prompt list", () => assert.equal((prompts.slice(prompts.indexOf("export const examplePrompts"), prompts.indexOf("];", prompts.indexOf("export const examplePrompts"))).match(/^  "/gm) || []).length, 12)],
  ["first-use prompts represent learning, Qur'an and Tabligh", () => {
    const start = prompts.indexOf("export const examplePrompts");
    const firstFour = prompts.slice(start, prompts.indexOf("];", start));
    assert.ok(firstFour.indexOf("five pillars of Islam") < firstFour.indexOf("Six Points of Tabligh"));
    assert.match(firstFour, /Show me Qur'an 2:255/);
    assert.match(firstFour, /da'wah respectfully/);
  }],
  ["all prompts still use explicit non-submit buttons", () => assert.match(chat, /type="button"[\s\S]*?className="chat-example-chip"[\s\S]*?onClick=\{\(\) => onExampleClick\(prompt\)\}/)],
  ["disclosure summary has a 44px target and visible keyboard focus", () => {
    assert.match(styles, /\.chat-more-examples > summary \{[\s\S]*?min-height: 44px/);
    assert.match(styles, /\.chat-more-examples > summary:focus-visible/);
  }],
];
for (const [name, run] of checks) { run(); console.log("PASS chat prompt UX: " + name); }
console.log(`Chat prompt disclosure checks: ${checks.length}/${checks.length} passed.`);
