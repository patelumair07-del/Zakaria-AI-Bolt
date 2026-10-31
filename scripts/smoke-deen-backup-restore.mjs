import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  createDeenPracticeBackup,
  DEEN_PRACTICE_BACKUP_FORMAT,
  DEEN_PRACTICE_BACKUP_SCHEMA_VERSION,
  DEEN_PRACTICE_BACKUP_MAX_BYTES,
  parseDeenPracticeBackup,
} from "../src/features/deen-practice/backup.ts";

const component = await readFile(new URL("../src/components/DeenPracticeTools.tsx", import.meta.url), "utf8");
const css = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
const reflectionStorage = await readFile(new URL("../src/features/deen-practice/reflection-storage.ts", import.meta.url), "utf8");
const sample = {
  checklist: { day: "2026-10-26", completed: ["prayer", "quran", "dua"] },
  dhikr: { day: "2026-10-26", presetId: "subhanallah", count: 33 },
  reflection: "A private reflection that must remain on-device unless the user chooses to back it up.",
};
const serialized = JSON.stringify({
  format: DEEN_PRACTICE_BACKUP_FORMAT,
  schemaVersion: DEEN_PRACTICE_BACKUP_SCHEMA_VERSION,
  exportedAt: "2026-10-26T11:00:00.000Z",
  ...sample,
});
let passed = 0;
function check(name, fn) { fn(); passed++; console.log(`PASS ${name}`); }
function rejects(raw, pattern) { assert.throws(() => parseDeenPracticeBackup(raw), pattern); }

check("backup format has an explicit product identifier", () => assert.equal(DEEN_PRACTICE_BACKUP_FORMAT, "zakaria-deen-practice-backup"));
check("backup schema version is explicit", () => assert.equal(DEEN_PRACTICE_BACKUP_SCHEMA_VERSION, 1));
check("backup parser has a 32 KB size ceiling", () => assert.equal(DEEN_PRACTICE_BACKUP_MAX_BYTES, 32768));
check("a valid backup is parsed", () => assert.deepEqual(parseDeenPracticeBackup(serialized), { exportedAt: "2026-10-26T11:00:00.000Z", ...sample }));
check("exporter creates a round-trippable backup", () => assert.deepEqual(parseDeenPracticeBackup(JSON.stringify(createDeenPracticeBackup(sample, "2026-10-26T11:00:00.000Z"))), { exportedAt: "2026-10-26T11:00:00.000Z", ...sample }));
check("invalid JSON is rejected", () => rejects("{not json", /valid JSON/));
check("non-object JSON is rejected", () => rejects("[]", /valid Zakaria AI backup/));
check("foreign backup format is rejected", () => rejects(serialized.replace(DEEN_PRACTICE_BACKUP_FORMAT, "other-app"), /not created by Zakaria AI/));
check("unknown schema versions are rejected", () => rejects(serialized.replace('"schemaVersion":1', '"schemaVersion":2'), /version is not supported/));
check("invalid export timestamp is rejected", () => rejects(serialized.replace("2026-10-26T11:00:00.000Z", "yesterday"), /timestamp is missing or invalid/));
check("noncanonical checklist date is rejected", () => rejects(serialized.replace('"day":"2026-10-26"', '"day":"2026-02-30"'), /checklist date is invalid/));
check("unknown checklist task is rejected", () => rejects(serialized.replace('"dua"]', '"worldly"]'), /unknown checklist item/));
check("duplicate checklist tasks are rejected", () => rejects(serialized.replace('["prayer","quran","dua"]', '["prayer","quran","prayer"]'), /duplicate checklist items/));
check("unknown dhikr preset is rejected", () => rejects(serialized.replace("subhanallah", "unknown"), /unknown dhikr selection/));
check("negative counter values are rejected", () => rejects(serialized.replace('"count":33', '"count":-1'), /outside the supported range/));
check("fractional counter values are rejected", () => rejects(serialized.replace('"count":33', '"count":3.5'), /outside the supported range/));
check("reflection above 1500 characters is rejected", () => rejects(JSON.stringify({ ...JSON.parse(serialized), reflection: "x".repeat(1501) }), /reflection is invalid or too long/));
check("oversized backup is rejected before parsing", () => rejects(" ".repeat(32_769), /too large/));
check("restore is previewed before confirmation", () => { assert.match(component, /setPendingBackup\(parsed\)/); assert.match(component, /Nothing has been replaced yet/); assert.match(component, /window\.confirm\("Restore this backup\?/); });
check("restored daily items are re-dated to the current local day", () => { assert.match(component, /setChecklist\(\{ day: today, completed:/); assert.match(component, /setDhikr\(\{ day: today, presetId:/); });
check("backup stays local and excludes chat/account tokens", () => { assert.match(component, /not uploaded to Zakaria AI/); assert.match(component, /Account details and saved chats are not included/); });
check("backup explicitly warns that reflections are sensitive", () => assert.match(component, /A backup may contain personal thoughts or religious reflections/));
check("clear-all action confirms before removing tool keys", () => { assert.match(component, /window\.confirm\("Clear the checklist, dhikr count and private reflection/); assert.match(component, /for \(const key of \[CHECKLIST_KEY, DHIKR_KEY, REFLECTION_KEY\]\)/); });
check("backup controls receive visible keyboard focus", () => assert.match(css, /\.deen-backup-actions button:focus-visible/));
check("corrupted checklist storage is handled as untrusted input", () => { assert.match(component, /safeRead<unknown>\(CHECKLIST_KEY/); assert.match(component, /typeof saved !== "object" \|\| saved === null \|\| Array\.isArray\(saved\)/); });
check("loaded checklist drops unknown and duplicate task identifiers", () => { assert.match(component, /allowedIds\.has\(id\)/); assert.match(component, /\[\.\.\.new Set\(completed\)\]/); });
check("loaded dhikr and reflection values respect runtime bounds", () => { assert.match(component, /Number\(candidate\.count\) <= 99_999/); assert.match(component, /readPreviousReflection\(reflectionStore\(\)\)/); assert.match(reflectionStorage, /typeof value === "string" && value\.length <= PRACTICE_REFLECTION_MAX_LENGTH/); });
check("backup layout adapts to narrow screens", () => assert.match(css, /@media \(max-width: 480px\) \{ \.deen-backup-actions/));

console.log(`\n${passed}/${passed} Deen practice backup/restore checks passed.`);
console.log("Scope: parser, UI source-contract and stylesheet checks; does not replace browser, typecheck or production-build tests.");
