import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  DAILY_DUAS,
  DUA_CATEGORY_LABELS,
  filterDuas,
  getAdjacentDua,
  getDailyDua,
  getDailyDuaIndex,
  getDuaStreak,
  getLocalDayKey,
  isDuaCompletedToday,
  markDuaCompleted,
  parseDuaPreferences,
  toggleFavorite,
} from "../src/features/daily-deen/daily-dua.ts";

process.env.TZ = "Europe/London";
const component = await readFile(new URL("../src/components/DailyDua.tsx", import.meta.url), "utf8");
const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
const css = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }

check("dua library has at least thirty source-linked entries", () => { assert.ok(DAILY_DUAS.length >= 30); assert.equal(new Set(Array.from({ length: 30 }, (_, index) => getDailyDua(new Date(2027, 0, index + 1)).id)).size, 30); });
check("dua ids are unique", () => assert.equal(new Set(DAILY_DUAS.map((dua) => dua.id)).size, DAILY_DUAS.length));
check("every declared category has at least one dua", () => { for (const category of Object.keys(DUA_CATEGORY_LABELS)) assert.ok(DAILY_DUAS.some((dua) => dua.category === category)); });
check("every dua contains Arabic script", () => { for (const dua of DAILY_DUAS) assert.match(dua.arabic, /[\u0600-\u06ff]/u); });
check("every dua includes transliteration", () => { for (const dua of DAILY_DUAS) assert.ok(dua.transliteration.length >= 10); });
check("every dua includes a meaningful English rendering", () => { for (const dua of DAILY_DUAS) assert.ok(dua.meaning.length >= 25); });
check("every dua includes reflection context", () => { for (const dua of DAILY_DUAS) assert.ok(dua.context.length >= 30); });
check("every dua is labelled as a Qur'an reference", () => { for (const dua of DAILY_DUAS) assert.match(dua.reference, /^Qur'an \d{1,3}:\d{1,3}(?:–\d{1,3})?$/); });
check("every dua links only to HTTPS Quran.com", () => { for (const dua of DAILY_DUAS) assert.match(dua.source, /^https:\/\/quran\.com\/\d{1,3}\/\d{1,3}(?:-\d{1,3})?$/); });
check("reference chapter and verse bind to the source path", () => { for (const dua of DAILY_DUAS) { const ref = dua.reference.replace("Qur'an ", "").replace("–", "-").replace(":", "/"); assert.equal(dua.source, `https://quran.com/${ref}`); } });
check("daily dua remains stable within one local calendar day", () => assert.equal(getDailyDua(new Date(2026, 9, 27, 0, 5)), getDailyDua(new Date(2026, 9, 27, 23, 55))));
check("daily dua advances by one slot on the next calendar day", () => { const a = getDailyDuaIndex(new Date(2026, 9, 27, 12)); const b = getDailyDuaIndex(new Date(2026, 9, 28, 12)); assert.equal(b, (a + 1) % DAILY_DUAS.length); });
check("1 January begins at the first dua", () => assert.equal(getDailyDuaIndex(new Date(2027, 0, 1, 12)), 0));
check("local day keys use YYYY-MM-DD", () => assert.equal(getLocalDayKey(new Date(2026, 9, 7, 12)), "2026-10-07"));
check("local day key ignores time within the same day", () => assert.equal(getLocalDayKey(new Date(2026, 2, 29, 0, 5)), getLocalDayKey(new Date(2026, 2, 29, 23, 55))));
check("next dua navigation wraps at the end", () => assert.equal(getAdjacentDua(DAILY_DUAS.at(-1).id, 1), DAILY_DUAS[0]));
check("previous dua navigation wraps at the beginning", () => assert.equal(getAdjacentDua(DAILY_DUAS[0].id, -1), DAILY_DUAS.at(-1)));
check("unfiltered library returns all duas", () => assert.equal(filterDuas(DAILY_DUAS, "", "all").length, DAILY_DUAS.length));
check("category filtering returns only that category", () => { const result = filterDuas(DAILY_DUAS, "", "forgiveness"); assert.ok(result.length >= 1); assert.ok(result.every((dua) => dua.category === "forgiveness")); });
check("search can find a dua by title", () => assert.ok(filterDuas(DAILY_DUAS, "increase me", "all").some((dua) => dua.id === "increase-knowledge")));
check("search can find a dua by reference", () => assert.deepEqual(filterDuas(DAILY_DUAS, "28:24", "all").map((dua) => dua.id), ["need-provision"]));
check("search can find a dua by category label", () => assert.ok(filterDuas(DAILY_DUAS, "family", "all").some((dua) => dua.id === "family-comfort")));
check("British favourite search recognises saved entries", () => assert.ok(filterDuas(DAILY_DUAS, "favourite", "all", ["family-comfort"]).some((dua) => dua.id === "family-comfort")));
check("American favorite search recognises saved entries", () => assert.ok(filterDuas(DAILY_DUAS, "favorite", "all", ["family-comfort"]).some((dua) => dua.id === "family-comfort")));
check("toggleFavorite adds a valid dua", () => assert.deepEqual(toggleFavorite([], "family-comfort"), ["family-comfort"]));
check("toggleFavorite removes an existing dua", () => assert.deepEqual(toggleFavorite(["family-comfort"], "family-comfort"), []));
check("toggleFavorite rejects unknown ids", () => assert.deepEqual(toggleFavorite(["bogus"], "bogus"), []));
check("preference parser fails closed for missing storage", () => assert.deepEqual(parseDuaPreferences(null), { favoriteIds: [], completedDayKeys: [], showTransliteration: true }));
check("preference parser fails closed for malformed JSON", () => assert.deepEqual(parseDuaPreferences("{"), { favoriteIds: [], completedDayKeys: [], showTransliteration: true }));
check("preference parser removes unknown and duplicate favourite ids", () => assert.deepEqual(parseDuaPreferences(JSON.stringify({ favoriteIds: ["family-comfort", "family-comfort", "bogus"] })).favoriteIds, ["family-comfort"]));
check("marking a dua complete stores today's local day once", () => { const date = new Date(2026, 9, 27, 12); assert.deepEqual(markDuaCompleted(["2026-10-27"], date), ["2026-10-27"]); });
check("today completion detection uses the local day key", () => assert.equal(isDuaCompletedToday(["2026-10-27"], new Date(2026, 9, 27, 23, 50)), true));
check("dua streak counts consecutive local days", () => assert.equal(getDuaStreak(["2026-10-25", "2026-10-26", "2026-10-27"], new Date(2026, 9, 27, 12)), 3));
check("DailyDua is mounted in the application", () => { assert.match(app, /import \{ DailyDua \}/); assert.match(app, /<DailyDua\s*\/>/); });
check("DailyDua interface exposes library, favourites, copy and read-today controls", () => { assert.match(component, /Dua library/); assert.match(component, /Favourites/); assert.match(component, /Mark as read today/); assert.match(component, /navigator\.clipboard\.writeText/); });
check("changing the selected dua clears stale clipboard feedback", () => { assert.match(component, /const selectDua = \(dua: DailyDuaEntry\) => \{\s*setSelectedDua\(dua\);\s*setCopyMessage\(""\);/); assert.equal((component.match(/selectDua\(/g) ?? []).length, 4); });
check("read and transliteration toggles expose pressed state", () => { assert.match(component, /onClick=\{handleCompleted\} disabled=\{completedToday\} aria-pressed=\{completedToday\}/); assert.match(component, /onClick=\{\(\) => updatePreferences\(\{ showTransliteration: !preferences\.showTransliteration \}\)\} aria-pressed=\{preferences\.showTransliteration\}/); });
check("DailyDua interface has responsive and focus-visible accessibility styling", () => { assert.match(css, /daily-dua-library-grid/); assert.match(css, /daily-dua-actions button:focus-visible/); assert.match(css, /@media \(max-width: 580px\)/); });
check("Daily Dua preferences synchronise across browser tabs", () => { assert.match(component, /window\.addEventListener\("storage", syncPreferences\)/); assert.match(component, /window\.removeEventListener\("storage", syncPreferences\)/); assert.match(component, /event\.key !== STORAGE_KEY && event\.key !== null/); assert.match(component, /event\.key === null \? null : event\.newValue/); });

assert.equal(passed, 39);
console.log(`\n${passed}/${passed} daily-dua feature assertions passed.`);
console.log("Scope: local data, pure logic and source/UI contract checks; Qur'anic source text still warrants qualified review before public release.");
