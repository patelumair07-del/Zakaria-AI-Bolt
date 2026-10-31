import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../supabase/functions/zakaria-ai-chat/index.ts", import.meta.url), "utf8");
const headers = source.match(/const corsHeaders = \{([\s\S]*?)\n\};/)?.[1] ?? "";
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check("chat response and preflight headers prohibit cache storage", () => {
  assert.match(headers, /Cache-Control.*no-store/);
  assert.match(headers, /Pragma.*no-cache/);
});
check("JSON responses include a UTF-8 content type", () => {
  assert.match(source, /Content-Type": "application\/json; charset=utf-8/);
});
check("JSON content is protected from MIME sniffing", () => {
  assert.match(headers, /X-Content-Type-Options.*nosniff/);
});
check("CORS advertises only the methods this chat endpoint actually supports", () => {
  assert.match(headers, /Access-Control-Allow-Methods.*POST, OPTIONS/);
  assert.doesNotMatch(headers, /GET|PUT|DELETE/);
});

console.log(`\n${passed}/${passed} response-security header assertions passed.`);
console.log("Scope: source-level checks only; confirm behaviour in a deployed non-production Edge Function before release.");
