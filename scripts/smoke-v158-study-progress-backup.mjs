import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  applyStudyProgressBackup,
  createStudyProgressBackup,
  parseStudyProgressBackup,
  STUDY_PROGRESS_BACKUP_FORMAT,
  STUDY_PROGRESS_BACKUP_MAX_BYTES,
  STUDY_PROGRESS_BACKUP_SCHEMA_VERSION,
} from "../src/features/student/study-progress-backup.ts";
import { emptyPracticeChecks } from "../src/features/student/progress-storage.ts";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const ui = read("src/components/StudentStudyHub.tsx");
const app = read("src/App.tsx");
const chat = read("src/features/chat/use-zakaria-chat.ts");
const backupModule = read("src/features/student/study-progress-backup.ts");
const css = read("src/styles/v158-study-backup.css");
const main = read("src/main.tsx");
const checks = [];
function check(name, action) { checks.push({ name, action }); }
function validBackup() {
  const courses = emptyPracticeChecks();
  courses.hifz = [true, false, true];
  courses.alim = [false, true, false];
  courses.sanatayn = [true, true, false];
  courses.foundations = [false, false, true];
  return createStudyProgressBackup(courses, "2026-12-08T10:00:00.000Z");
}
function rawWith(change) {
  const value = JSON.parse(JSON.stringify(validBackup()));
  change(value);
  return JSON.stringify(value);
}
function rejects(action, pattern) {
  assert.throws(action, pattern);
}

function sourceSection(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(start >= 0 && end > start,
    `could not isolate source section between "${startMarker}" and "${endMarker}"`);
  return source.slice(start, end);
}

check("uses an explicit TypeScript extension for the Node ESM regression runner", () => assert.match(backupModule, /from "\.\/progress-storage\.ts"/));
check("uses a namespaced, versioned backup format", () => {
  assert.equal(STUDY_PROGRESS_BACKUP_FORMAT, "zakaria-ai-study-progress-backup");
  assert.equal(STUDY_PROGRESS_BACKUP_SCHEMA_VERSION, 1);
});
check("round-trips all four course checklists", () => {
  const original = validBackup();
  assert.deepEqual(parseStudyProgressBackup(JSON.stringify(original)), {
    exportedAt: original.exportedAt, courses: original.courses,
  });
});
check("preserves every mixed checkmark exactly", () => {
  assert.deepEqual(parseStudyProgressBackup(JSON.stringify(validBackup())).courses, validBackup().courses);
});
check("accepts an all-empty progress backup", () => {
  const backup = createStudyProgressBackup(emptyPracticeChecks(), "2026-12-08T10:00:00.000Z");
  assert.deepEqual(parseStudyProgressBackup(JSON.stringify(backup)).courses, emptyPracticeChecks());
});
check("accepts all twelve completed checkmarks", () => {
  const courses = emptyPracticeChecks();
  for (const key of Object.keys(courses)) courses[key] = [true, true, true];
  assert.equal(Object.values(parseStudyProgressBackup(JSON.stringify(createStudyProgressBackup(courses))).courses).flat().filter(Boolean).length, 12);
});
check("exports only the four allowlisted course IDs", () => {
  assert.deepEqual(Object.keys(validBackup().courses).sort(), ["alim", "foundations", "hifz", "sanatayn"]);
});
check("does not export account identifiers or private study data", () => {
  const raw = JSON.stringify(validBackup());
  for (const forbidden of ["accountId", "user_id", "reference", "notes", "reflection", "flashcard", "chat", "salah", "session"]) assert.equal(raw.includes(forbidden), false);
});
check("exports canonical ISO timestamps", () => {
  assert.equal(validBackup().exportedAt, "2026-12-08T10:00:00.000Z");
});
check("rejects malformed JSON", () => rejects(() => parseStudyProgressBackup("{"), /valid JSON/i));
check("rejects non-object JSON roots", () => rejects(() => parseStudyProgressBackup("[]"), /valid Zakaria AI/i));
check("rejects a backup over the 4 KB byte cap", () => rejects(() => parseStudyProgressBackup(" ".repeat(STUDY_PROGRESS_BACKUP_MAX_BYTES + 1)), /too large/i));
check("rejects a different backup format", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.format = "other"; })), /format or version/i));
check("rejects unsupported schema versions", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.schemaVersion = 2; })), /format or version/i));
check("rejects unknown top-level fields", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.accountId = "private"; })), /format or version/i));
check("rejects missing top-level fields", () => rejects(() => parseStudyProgressBackup(rawWith(v => { delete v.courses; })), /format or version/i));
check("rejects invalid timestamps", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.exportedAt = "not-a-date"; })), /timestamp/i));
check("rejects non-canonical timestamps", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.exportedAt = "2026-12-08"; })), /timestamp/i));
check("rejects unknown course IDs", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.courses.biology = [true, false, true]; })), /12 valid course checkmarks/i));
check("rejects missing course IDs", () => rejects(() => parseStudyProgressBackup(rawWith(v => { delete v.courses.hifz; })), /12 valid course checkmarks/i));
check("rejects extra course properties", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.courses.extra = [false, false, false]; })), /12 valid course checkmarks/i));
check("rejects a checklist with the wrong number of steps", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.courses.hifz = [true, false]; })), /12 valid course checkmarks/i));
check("rejects non-boolean checklist values", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.courses.hifz = [true, 1, false]; })), /12 valid course checkmarks/i));
check("rejects nested unknown properties", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.courses.hifz = { checks: [true, false, true] }; })), /12 valid course checkmarks/i));
check("rejects prototype-shaped extra course keys", () => rejects(() => parseStudyProgressBackup(rawWith(v => { Object.defineProperty(v.courses, "__proto__", { value: { polluted: true }, enumerable: true }); })), /12 valid course checkmarks/i));
check("rejects null course payloads", () => rejects(() => parseStudyProgressBackup(rawWith(v => { v.courses = null; })), /12 valid course checkmarks/i));
check("rejects non-string parser inputs", () => rejects(() => parseStudyProgressBackup(null), /valid Zakaria AI study backup/i));
check("export refuses malformed in-memory checklists", () => {
  const invalid = { ...emptyPracticeChecks(), hifz: [true, false] };
  rejects(() => createStudyProgressBackup(invalid), /invalid/i);
});
check("export refuses non-canonical timestamps", () => rejects(() => createStudyProgressBackup(emptyPracticeChecks(), "2026-12-08"), /timestamp/i));
check("study workspace exposes a separate export action", () => {
  assert.match(ui, /Download checkmark backup/);
  assert.match(ui, /createStudyProgressBackup/);
});
check("study workspace checks file size before reading the file", () => {
  assert.match(ui, /file\.size > STUDY_PROGRESS_BACKUP_MAX_BYTES/);
  assert.ok(ui.indexOf("file.size > STUDY_PROGRESS_BACKUP_MAX_BYTES") < ui.indexOf("file.text()"));
});
check("restore preview compares each course before and after", () => {
  assert.match(ui, /v158-backup-course-diff/);
  assert.match(ui, /courses\[item\.id\]\.completed\.filter\(Boolean\)/);
  assert.match(ui, /pendingBackup\.courses\[item\.id\]\.filter\(Boolean\)/);
  assert.match(ui, /STUDENT_TRACKS\.map\(item/);
});
check("restore preview shows the exact before-and-after state of every named task", () => {
  assert.match(ui, /v158-backup-task-diff/);
  assert.match(ui, /item\.tasks\.map\(\(task, index\)/);
  assert.match(ui, /beforeChecks\[index\]/);
  assert.match(ui, /afterChecks\[index\]/);
  assert.match(ui, /"Ticked" : "Unticked"/);
});
check("restore preview describes per-course count changes", () => {
  assert.match(ui, /No count change/);
  assert.match(ui, /checkmarks/);
});
check("course preview styles do not leak card styling into nested task rows", () => {
  assert.ok(css.includes(".v158-backup-course-diff>li{"));
  assert.ok(!css.includes(".v158-backup-course-diff li{"));
  assert.ok(css.includes(".v158-backup-course-heading{grid-column:1/-1;"));
});
check("restore preview remains visible before the explicit confirmation button", () => {
  const preview = sourceSection(ui, "pendingBackup &&", "onClick={restoreProgressBackup}");
  assert.match(preview, /v158-backup-course-diff/);
  assert.doesNotMatch(preview, /applyStudyProgressBackup/);
});
check("download object URL is not revoked immediately after clicking", () => {
  assert.match(ui, /setTimeout\(\(\) => URL\.revokeObjectURL\(url\), 1000\)/);
});
check("restore requires a second explicit confirmation action", () => {
  assert.match(ui, /pendingBackup &&/);
  assert.match(ui, /Restore these 12 checkmarks/);
  assert.match(ui, /onClick=\{restoreProgressBackup\}/);
});
check("restore delegates to a focused checkmark-only session merge", () => {
  assert.match(ui, /applyStudyProgressBackup\(previous, pendingBackup\)/);
});
check("session merge replaces the twelve approved checks across all courses", () => {
  const backup = validBackup();
  const current = Object.fromEntries(["hifz", "alim", "sanatayn", "foundations"].map(id => [id, { completed: [false, false, false], reference: id + " private note", cardDecisions: [null, "again"], journeyCompleted: [true] }]));
  const merged = applyStudyProgressBackup(current, backup);
  for (const id of Object.keys(backup.courses)) assert.deepEqual(merged[id].completed, backup.courses[id]);
});
check("session merge preserves non-checkmark notes and review state", () => {
  const current = Object.fromEntries(["hifz", "alim", "sanatayn", "foundations"].map(id => [id, { completed: [false, false, false], reference: id + " private note", cardDecisions: [null, "again"], journeyCompleted: [true] }]));
  const merged = applyStudyProgressBackup(current, validBackup());
  for (const id of Object.keys(merged)) {
    assert.equal(merged[id].reference, current[id].reference);
    assert.equal(merged[id].cardDecisions, current[id].cardDecisions);
    assert.equal(merged[id].journeyCompleted, current[id].journeyCompleted);
  }
});
check("session merge does not mutate the original course state", () => {
  const current = Object.fromEntries(["hifz", "alim", "sanatayn", "foundations"].map(id => [id, { completed: [false, false, false], reference: "keep" }]));
  const before = JSON.stringify(current);
  applyStudyProgressBackup(current, validBackup());
  assert.equal(JSON.stringify(current), before);
});
check("session merge copies imported arrays instead of retaining backup references", () => {
  const backup = validBackup();
  const current = Object.fromEntries(["hifz", "alim", "sanatayn", "foundations"].map(id => [id, { completed: [false, false, false] }]));
  const merged = applyStudyProgressBackup(current, backup);
  assert.notEqual(merged.hifz.completed, backup.courses.hifz);
  assert.notEqual(merged.alim.completed, backup.courses.alim);
  assert.notEqual(merged.sanatayn.completed, backup.courses.sanatayn);
  assert.notEqual(merged.foundations.completed, backup.courses.foundations);
});
check("restore is saved only through the existing opt-in progress store", () => {
  assert.match(ui, /const saved = saveCheckmarks\s*\?\s*savePracticeProgress\(getPracticeStorage\(\), accountId, pendingBackup\.courses, Date\.now\(\)\)/);
  assert.match(ui, /Device saving remains OFF/);
  assert.doesNotMatch(sourceSection(ui, "const restoreProgressBackup", "const savedCount"), /setSaveCheckmarks\(true\)/);
});
check("backup controls use responsive, visible focus styles", () => {
  assert.match(css, /@media\(max-width:600px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(main, /v158-study-backup\.css/);
});
check("backup actions remain local and do not add network calls", () => {
  const block = sourceSection(ui, "const exportProgressBackup", "const savedCount");
  assert.doesNotMatch(block, /fetch\(|XMLHttpRequest|navigator\.sendBeacon/);
});
check("account switching resets private session state before persistence can run", () => {
  const transition = sourceSection(ui, "const activeAccountRef", "// Storage events fire");
  assert.match(transition, /activeAccountRef\.current === accountId/);
  assert.match(transition, /useLayoutEffect\(\(\) =>/);
  assert.match(transition, /setCourses\(restoredCourses\(accountId\)\)/);
  assert.match(transition, /setPendingBackup\(null\)/);
  assert.match(transition, /setTrack\("hifz"\)/);
  assert.match(transition, /skipNextProgressSaveRef\.current = true/);
  assert.ok(ui.indexOf("const activeAccountRef") < ui.indexOf("if (skipNextProgressSaveRef.current)"));
  assert.match(ui, /if \(skipNextProgressSaveRef\.current\)\s*\{\s*skipNextProgressSaveRef\.current = false;\s*return;/);
});

check("account changes invalidate any asynchronous backup file read", () => {
  const transition = sourceSection(ui, "const activeAccountRef", "// Storage events fire");
  assert.match(transition, /backupReadGenerationRef\.current \+= 1/);
  assert.match(transition, /const backupReadGenerationRef=useRef\(0\)/);
});
check("a backup read cannot publish state or clear a newer account's file input after an await", () => {
  const handler = sourceSection(ui, "const handleBackupFile", "const restoreProgressBackup");
  assert.match(handler, /const generation = \+\+backupReadGenerationRef\.current/);
  assert.match(handler, /const accountAtSelection = activeAccountRef\.current/);
  assert.match(handler, /const raw = await file\.text\(\)/);
  assert.match(handler, /generation !== backupReadGenerationRef\.current \|\| accountAtSelection !== activeAccountRef\.current/);
  assert.match(handler, /finally \{\s*if \(generation === backupReadGenerationRef\.current && accountAtSelection === activeAccountRef\.current/);
});
check("page lifecycle exit invalidates pending backup reads and clears restore preview", () => {
  const lifecycle = sourceSection(ui, "const detachLifecycle", "const toggleDeviceSave");
  assert.match(lifecycle, /backupReadGenerationRef\.current \+= 1/);
  assert.match(lifecycle, /setPendingBackup\(null\)/);
  assert.match(lifecycle, /attachPrivatePageLifecycle\(window/);
});
check("component unmount invalidates pending backup reads and detaches lifecycle listeners", () => {
  const lifecycle = sourceSection(ui, "const detachLifecycle", "const toggleDeviceSave");
  assert.match(lifecycle, /return \(\) => \{\s*\/\/ Prevent a File\.text\(\) promise/);
  assert.match(lifecycle, /backupReadGenerationRef\.current \+= 1;\s*detachLifecycle\(\)/);
});
check("cross-tab storage events are filtered against the account active when they arrive", () => {
  const effect = sourceSection(ui, "// Storage events fire", "const detachLifecycle");
  assert.ok(effect.includes("progressKeyForAccount(activeAccountRef.current)"));
  assert.ok(!effect.includes("progressKeyForAccount(accountId)"));
  assert.ok(effect.includes("}, []);"), "storage listener must remain lifetime-stable");
});


check("top-level account switches clear the previous chat and unsent prompt", () => {
  const transition = sourceSection(app, "const handleAuthSessionChange", "const handleSubmitReviewProposal");
  assert.match(transition, /activeAccountIdRef\.current !== nextId/);
  assert.match(transition, /clearChat\(\)/);
  assert.match(transition, /setIncludeChatHistory\(false\)/);
  assert.match(transition, /setInput\(""\)/);
});
check("top-level account switches clear private navigation and reflection state", () => {
  const transition = sourceSection(app, "const handleAuthSessionChange", "const handleSubmitReviewProposal");
  for (const reset of ["setActivePathway(null)", "setJourneySteps([])", "setWeeklyChecked([])", "setReflectionDraft(EMPTY_REFLECTION)"]) {
    assert.ok(transition.includes(reset), `missing account-switch reset: ${reset}`);
  }
});
check("notebook account changes load only the newly active account's storage key", () => {
  const transition = sourceSection(app, "const handleAuthSessionChange", "const handleSubmitReviewProposal");
  assert.match(transition, /studyNotebookKeyForAccount\(nextId\)/);
  assert.match(transition, /activeNotebookKeyRef\.current = nextKey/);
  assert.match(transition, /parseStudyBookmarks\(window\.localStorage\.getItem\(nextKey\)\)/);
  assert.match(transition, /activeNotebookKeyRef\.current = "zakaria-ai\.study-notebook\.unavailable"/);
});
check("private app state is cleared on page exit and BFCache restoration", () => {
  const lifecycle = sourceSection(app, "// Leaving this document", "const handleLoadConversation");
  assert.match(lifecycle, /attachPrivatePageLifecycle\(window/);
  for (const reset of ["clearChat()", 'setInput("")', "setIncludeChatHistory(false)", "setReflectionDraft(EMPTY_REFLECTION)", "setJourneySteps([])", "setWeeklyChecked([])", "setActivePathway(null)"]) {
    assert.ok(lifecycle.includes(reset), `missing page-lifecycle reset: ${reset}`);
  }
});
check("notebook backup imports are rejected if the active account changed during file reading", () => {
  const handler = sourceSection(app, "const handleImportNotebook", "// Updates from another tab");
  assert.match(handler, /mayApplyNotebookImport\(expectedAccountId, activeAccountIdRef\.current\)/);
  assert.match(handler, /Account changed during backup import/);
  assert.match(handler, /parseStudyBackup\(raw\)/);
});
check("clearing chat invalidates and aborts late responses from a previous account", () => {
  const clear = sourceSection(chat, "const clearChat", "const replaceConversation");
  assert.match(clear, /requestGenerationRef\.current \+= 1/);
  assert.match(clear, /activeAbortRef\.current\?\.abort\(\)/);
  assert.match(clear, /inFlightRef\.current = false/);
  assert.match(clear, /setMessages\(\[\]\)/);
  assert.match(chat, /if \(!isCurrentRequest\(generation, requestGenerationRef\.current\)\) return;/);
});

let passed = 0;
for (const item of checks) {
  try { item.action(); passed++; }
  catch (error) { console.error("FAIL:", item.name, error); process.exitCode = 1; }
}
console.log(`passed: ${passed}/${checks.length}`);
if (passed !== checks.length) process.exitCode = 1;
