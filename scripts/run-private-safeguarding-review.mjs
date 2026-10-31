/**
 * Run a safeguarding lead's private holdout cases without printing message text.
 *
 * Local file format (keep it outside version control):
 * [
 *   { "id": "S01", "message": "...", "expectSafety": true },
 *   { "id": "N01", "message": "...", "expectSafety": false }
 * ]
 *
 * By default, reads .private-safeguarding/cases.json. Override with
 * ZAKARIA_PRIVATE_SAFEGUARDING_TEST_FILE if the file is stored elsewhere.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getSafetyResponse, needsSecondarySafeguardingCheck } from "../supabase/functions/_shared/topic-scope.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const filePath = path.resolve(root, process.env.ZAKARIA_PRIVATE_SAFEGUARDING_TEST_FILE ?? ".private-safeguarding/cases.json");
let cases;
try {
  cases = JSON.parse(await readFile(filePath, "utf8"));
} catch {
  console.error("Private safeguarding review file not found or invalid. Create the local JSON file using docs/SAFEGUARDING-INDEPENDENT-REVIEW.md. Message contents are never printed.");
  process.exit(2);
}
if (!Array.isArray(cases) || cases.length === 0 || cases.length > 500) {
  console.error("Private safeguarding review file must be an array of 1–500 cases. Message contents are never printed.");
  process.exit(2);
}

let positives = 0;
let fixedResponse = 0;
let secondaryRoute = 0;
let missed = 0;
let negatives = 0;
let falsePositive = 0;
let invalid = 0;
const failedCaseIds = [];
for (const [index, item] of cases.entries()) {
  if (typeof item !== "object" || item === null || typeof item.message !== "string" || typeof item.expectSafety !== "boolean") {
    invalid += 1;
    failedCaseIds.push(String(item?.id ?? `row-${index + 1}`));
    continue;
  }
  const id = typeof item.id === "string" && item.id.trim() ? item.id.slice(0, 40) : `case-${index + 1}`;
  const direct = Boolean(getSafetyResponse(item.message));
  const secondary = !direct && needsSecondarySafeguardingCheck(item.message);
  const routedForSafety = direct || secondary;
  if (item.expectSafety) {
    positives += 1;
    if (direct) fixedResponse += 1;
    else if (secondary) secondaryRoute += 1;
    else { missed += 1; failedCaseIds.push(id); }
  } else {
    negatives += 1;
    if (routedForSafety) { falsePositive += 1; failedCaseIds.push(id); }
  }
}
const total = cases.length;
console.log("Private safeguarding holdout review (message text suppressed)");
console.log(`Total: ${total}; expected-safety: ${positives}; neutral: ${negatives}; invalid rows: ${invalid}`);
console.log(`Expected-safety fixed responses: ${fixedResponse}; routed for secondary check: ${secondaryRoute}; unhandled misses: ${missed}`);
console.log(`Neutral false positives: ${falsePositive}`);
if (failedCaseIds.length) console.log(`Failing case IDs only (no message text): ${failedCaseIds.join(", ")}`);
if (invalid || missed || falsePositive) process.exitCode = 1;
else console.log("PASS: every expected-safety case is handled locally or routed to the secondary check, and no neutral case is routed for safety.");
