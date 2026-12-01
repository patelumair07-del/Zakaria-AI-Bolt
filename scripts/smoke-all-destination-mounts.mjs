[Reading 41 lines from start (total: 41 lines, 0 remaining)]

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL_TABS } from "../src/features/navigation/full-tabs.ts";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const expected = [
  "home", "start-here", "chat", "daily-deen", "quran-references", "hadith-guide",
  "duas", "surah", "explore", "learning-goals", "activities", "source-review",
  "deen-tools", "salah", "jamaat", "updates", "visitor", "scholar", "journey",
  "notebook", "account", "how-it-works", "help", "about",
];
const ids = ALL_TABS.map(tab => tab.id);
assert.equal(ids.length, 24, "The canonical registry must contain exactly 24 destinations");
assert.equal(new Set(ids).size, 24, "Every canonical destination ID must be unique");
assert.deepEqual([...ids].sort(), [...expected].sort(), "The registry must retain all 24 expected destinations");

const missing = [];
for (const id of ids) {
  let mounted = false;
  if (id === "home") {
    mounted = /activeSection === "home" \? \(/.test(app) && /<Hero\b/.test(app) && /<HomeQuickStart\b/.test(app);
  } else if (id === "account") {
    mounted = /id="tab-panel-account"[\s\S]*?hidden=\{activeSection !== "account"\}/.test(app) && /<AccountPanel\b/.test(app);
  } else if (id === "learning-goals") {
    mounted = /hidden=\{activeSection !== "learning-goals"\}/.test(app) && /<StudentStudyHub\b/.test(app);
  } else {
    const routeCondition = new RegExp('activeSection === "' + id + '"');
    mounted = routeCondition.test(app);
  }
  if (!mounted) missing.push(id);
}
assert.deepEqual(missing, [], "Every canonical destination must have a corresponding mounted App route");
assert.match(app, /<PageLoadBoundary key=\{activeSection\}/, "Each active page must be protected by the page error boundary");
assert.match(app, /<Suspense fallback=/, "Lazy-loaded destinations must have a loading fallback");
assert.match(app, /role="region"[\s\S]*?aria-label=\{\x60\$\{tabForId\(activeSection\)\.label\} page\x60\}/, "The active route container must expose a named region");

console.log("PASS: exact 24-destination registry retained with no duplicate IDs.");
console.log("PASS: every destination has a dedicated App mounting path.");
console.log("PASS: Home, Account and preserved Student Study Hub mounting paths are checked explicitly.");
console.log("PASS: active routes retain page error, loading and accessible-region boundaries.");
console.log("24-destination App mapping audit: 4/4 passed; static source assertions only.");

[executed on device: penguin (fbe76812-4cca-4d50-814b-440b38dbdd7f)]