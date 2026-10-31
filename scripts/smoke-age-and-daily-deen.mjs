import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getAgeCategory, AGE_CATEGORIES } from "../src/features/daily-deen/age-groups.ts";
import { DAILY_DEEN_ENTRIES, getDailyDeenEntry } from "../src/features/daily-deen/daily-content.ts";

const accountUi = await readFile(new URL("../src/components/AccountPanel.tsx", import.meta.url), "utf8");
const accountApi = await readFile(new URL("../src/features/account-api.ts", import.meta.url), "utf8");
const migration = await readFile(new URL("../supabase/migrations/20261024190000_add_age_category_to_profiles.sql", import.meta.url), "utf8");
const edge = await readFile(new URL("../supabase/functions/zakaria-ai-chat/index.ts", import.meta.url), "utf8");
let passed = 0;
function check(name, fn) { fn(); passed++; console.log(`PASS ${name}`); }

check("all six audience categories exist", () => assert.deepEqual(AGE_CATEGORIES, ["kids", "teens", "youth", "adults", "middle-aged", "elderly"]));
check("kids boundaries are 5 through 12", () => { assert.equal(getAgeCategory(5), "kids"); assert.equal(getAgeCategory(12), "kids"); });
check("teens boundaries are 13 through 17", () => { assert.equal(getAgeCategory(13), "teens"); assert.equal(getAgeCategory(17), "teens"); });
check("youth boundaries are 18 through 24", () => { assert.equal(getAgeCategory(18), "youth"); assert.equal(getAgeCategory(24), "youth"); });
check("adult boundaries are 25 through 44", () => { assert.equal(getAgeCategory(25), "adults"); assert.equal(getAgeCategory(44), "adults"); });
check("middle-aged boundaries are 45 through 64", () => { assert.equal(getAgeCategory(45), "middle-aged"); assert.equal(getAgeCategory(64), "middle-aged"); });
check("elderly category begins at 65 and ends at 120", () => { assert.equal(getAgeCategory(65), "elderly"); assert.equal(getAgeCategory(120), "elderly"); });
check("invalid ages fail closed", () => { assert.equal(getAgeCategory(4), null); assert.equal(getAgeCategory(121), null); assert.equal(getAgeCategory(12.5), null); assert.equal(getAgeCategory(Number.NaN), null); });
check("daily content has at least seven rotating entries", () => assert.ok(DAILY_DEEN_ENTRIES.length >= 7));
check("every daily entry has a Qur'an reference, source and explanation", () => { for (const item of DAILY_DEEN_ENTRIES) { assert.match(item.quran.reference, /Qur'an/); assert.match(item.quran.source, /^https:\/\/quran\.com\//); assert.ok(item.quran.explanation.length > 30); } });
check("every daily entry has a hadith reference, source and explanation", () => { for (const item of DAILY_DEEN_ENTRIES) { assert.match(item.hadith.reference, /Sahih/); assert.match(item.hadith.source, /^https:\/\/sunnah\.com\//); assert.ok(item.hadith.explanation.length > 30); } });
check("every daily entry provides a reflection for all six age groups", () => { for (const item of DAILY_DEEN_ENTRIES) for (const category of AGE_CATEGORIES) assert.ok(item.ageNotes[category].length > 20); });
check("daily entry is stable within a local calendar day", () => { const a = getDailyDeenEntry(new Date(2026, 9, 24, 1)); const b = getDailyDeenEntry(new Date(2026, 9, 24, 23, 59)); assert.equal(a, b); });
check("daily rotation follows local calendar dates across UK spring DST", () => { process.env.TZ = "Europe/London"; const date = new Date(2026, 2, 30, 12); const expectedIndex = Math.floor((Date.UTC(2026, 2, 30) - Date.UTC(2026, 0, 1)) / 86_400_000) % DAILY_DEEN_ENTRIES.length; assert.equal(getDailyDeenEntry(date), DAILY_DEEN_ENTRIES[expectedIndex]); });
check("daily rotation follows local calendar dates across UK autumn DST", () => { process.env.TZ = "Europe/London"; const date = new Date(2026, 9, 26, 12); const expectedIndex = Math.floor((Date.UTC(2026, 9, 26) - Date.UTC(2026, 0, 1)) / 86_400_000) % DAILY_DEEN_ENTRIES.length; assert.equal(getDailyDeenEntry(date), DAILY_DEEN_ENTRIES[expectedIndex]); });
check("sign-up accepts age and stores only the derived category in profile metadata", () => { assert.match(accountUi, /id="account-age"[^>]*type="number"/); assert.match(accountApi, /age_category: ageCategory/); assert.match(accountApi, /if \(!response\.ok\) return fallback/); assert.match(accountApi, /safeProfileDisplayName/); assert.doesNotMatch(accountApi, /date_of_birth|birth_date|exact_age/); });
check("under-13 signup is paused until verified guardian safeguards exist", () => { assert.match(accountUi, /Number\(age\) < 13/); assert.match(accountUi, /Accounts for under-13s are paused/); assert.match(accountApi, /ageCategory === "kids"/); });
check("signed-in users can update their age category without storing exact age", () => { assert.match(accountUi, /id="profile-age-update"/); assert.match(accountUi, /handleAgeCategoryUpdate/); assert.match(accountApi, /age_category: ageCategory/); });
check("database restricts stored age category to the six known values", () => { assert.match(migration, /age_category IN \('kids', 'teens', 'youth', 'adults', 'middle-aged', 'elderly'\)/); assert.match(migration, /exact age entered at sign-up[\s\S]*?not persisted/); });
check("edge function validates audience category and adds age-appropriate guidance", () => { assert.match(edge, /validAudienceCategories/); assert.match(edge, /AGE-APPROPRIATE PRESENTATION/); assert.match(edge, /Never change Islamic evidence or rulings based on age/); });

console.log(`\n${passed}/${passed} age-category and daily-Deen assertions passed.`);
console.log("Scope: local source/data checks only; not a substitute for full app tests, database execution or religious review.");
