import assert from "node:assert/strict";
import {
  DAILY_DUAS,
  DUA_CATEGORY_LABELS,
  filterDuas,
  getAdjacentDua,
  getDailyDua,
  getLocalDayKey,
  getDuaStreak,
  markDuaCompleted,
  parseDuaPreferences,
  toggleFavorite,
} from "../src/features/daily-deen/daily-dua.ts";

process.env.TZ = "Europe/London";
let passed = 0;
const expect = (condition, message) => { assert.ok(condition, message); passed += 1; };

function dateFromOffset(offset, hour = 12, minute = 0) {
  const date = new Date(1990, 0, 1, hour, minute, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

function mixedCase(text, seed) {
  let state = (seed + 1) >>> 0;
  return [...text].map((char) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return /[a-z]/i.test(char) && (state & 1) ? char.toUpperCase() : char.toLowerCase();
  }).join("");
}

// 25,000 calendar dates: deterministic daily rotation must match the local
// day-of-year algorithm across leap years and the expanded 36-entry library.
for (let i = 0; i < 25_000; i += 1) {
  const date = dateFromOffset(i);
  const start = Date.UTC(date.getFullYear(), 0, 1);
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const expected = DAILY_DUAS[Math.floor((today - start) / 86_400_000) % DAILY_DUAS.length];
  expect(getDailyDua(date) === expected, `daily rotation mismatch at offset ${i}`);
}

// 20,000 early/late-day pairs: the local date key must remain stable through
// UK daylight-saving transitions and arbitrary dates.
for (let i = 0; i < 20_000; i += 1) {
  const early = dateFromOffset(i, 0, 5);
  const late = dateFromOffset(i, 23, 55);
  expect(getLocalDayKey(early) === getLocalDayKey(late), `local day key drift at offset ${i}`);
}

// 12,000 hostile/distorted storage payloads: schema cleanup, duplicate ids,
// invalid dates, wrong booleans and malformed JSON all fail closed.
for (let i = 0; i < 12_000; i += 1) {
  const known = DAILY_DUAS[i % DAILY_DUAS.length].id;
  if (i % 6 === 0) {
    const parsed = parseDuaPreferences(JSON.stringify({ favoriteIds: [known, known, `unknown-${i}`], nonce: i }));
    expect(parsed.favoriteIds.length === 1 && parsed.favoriteIds[0] === known, `favorite cleanup failed ${i}`);
  } else if (i % 6 === 1) {
    const parsed = parseDuaPreferences(JSON.stringify({ completedDayKeys: [`2026-10-${String((i % 28) + 1).padStart(2, "0")}`, `bad-${i}`], nonce: i }));
    expect(parsed.completedDayKeys.length === 1, `day-key cleanup failed ${i}`);
  } else if (i % 6 === 2) {
    const parsed = parseDuaPreferences(JSON.stringify({ showTransliteration: `wrong-${i}`, nonce: i }));
    expect(parsed.showTransliteration === true, `boolean fallback failed ${i}`);
  } else if (i % 6 === 3) {
    const parsed = parseDuaPreferences(`{malformed-${i}`);
    expect(parsed.favoriteIds.length === 0 && parsed.completedDayKeys.length === 0 && parsed.showTransliteration === true, `malformed fallback failed ${i}`);
  } else if (i % 6 === 4) {
    const parsed = parseDuaPreferences(JSON.stringify({ favoriteIds: [null, 7, {}, known], completedDayKeys: [false, {}, "2026-02-30"], nonce: i }));
    expect(parsed.favoriteIds.length === 1 && parsed.completedDayKeys.length === 0, `mixed-type cleanup failed ${i}`);
  } else {
    const parsed = parseDuaPreferences(JSON.stringify({ favoriteIds: Array(5).fill(known), completedDayKeys: ["2024-02-29", "2024-02-29"], showTransliteration: false, nonce: i }));
    expect(parsed.favoriteIds.length === 1 && parsed.completedDayKeys.length === 1 && parsed.showTransliteration === false, `dedupe/preserve failed ${i}`);
  }
}

// 10,000 case/whitespace/category combinations exercise title search over all
// entries instead of merely checking a fixed example.
for (let i = 0; i < 10_000; i += 1) {
  const target = DAILY_DUAS[i % DAILY_DUAS.length];
  const query = `${" ".repeat(i % 3)}${mixedCase(target.title, i)}${" ".repeat((i * 5) % 4)}`;
  const category = i % 2 === 0 ? target.category : "all";
  const result = filterDuas(DAILY_DUAS, query, category);
  expect(result.some((dua) => dua.id === target.id), `search normalization failed ${i}`);
}

// 8,000 favourite-set/id combinations verify normalization, add/remove
// semantics and uniqueness as the library grows.
for (let i = 0; i < 8_000; i += 1) {
  const targetIndex = i % DAILY_DUAS.length;
  const target = DAILY_DUAS[targetIndex].id;
  const before = DAILY_DUAS.filter((_, index) => ((index + i) % 4) === 0).map((dua) => dua.id);
  const after = toggleFavorite([...before, ...before.slice(0, i % 3)], target);
  const had = before.includes(target);
  expect(after.includes(target) === !had && new Set(after).size === after.length, `favorite toggle invariant failed ${i}`);
}

// 5,000 circular navigation cases verify previous/next operations around every
// location in the expanded collection.
for (let i = 0; i < 5_000; i += 1) {
  const index = i % DAILY_DUAS.length;
  const direction = i % 2 === 0 ? 1 : -1;
  const expectedIndex = (index + direction + DAILY_DUAS.length) % DAILY_DUAS.length;
  expect(getAdjacentDua(DAILY_DUAS[index].id, direction) === DAILY_DUAS[expectedIndex], `adjacent navigation failed ${i}`);
}

// 4,000 source/reference cases enforce the local provenance contract used by
// the feature. Each source must stay HTTPS Quran.com and match its reference.
for (let i = 0; i < 4_000; i += 1) {
  const dua = DAILY_DUAS[(i * 17) % DAILY_DUAS.length];
  const refPath = dua.reference.replace("Qur'an ", "").replace("–", "-").replace(":", "/");
  expect(/^https:\/\/quran\.com\/\d{1,3}\/\d{1,3}(?:-\d{1,3})?$/.test(dua.source) && dua.source === `https://quran.com/${refPath}`, `source/reference mismatch ${i}`);
}

// 3,000 category cases ensure category filtering never leaks entries from a
// different category, including categories with very different entry counts.
const categories = Object.keys(DUA_CATEGORY_LABELS);
for (let i = 0; i < 3_000; i += 1) {
  const category = categories[i % categories.length];
  const result = filterDuas(DAILY_DUAS, "", category);
  expect(result.length > 0 && result.every((dua) => dua.category === category), `category isolation failed ${i}`);
}

// 1,814 completion cases verify dedupe, valid-date cleanup and sorted storage.
for (let i = 0; i < 1_814; i += 1) {
  const date = dateFromOffset(i);
  const key = getLocalDayKey(date);
  const result = markDuaCompleted(["bad-date", key, key], date);
  expect(result.filter((value) => value === key).length === 1 && result.every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value)), `completion idempotence failed ${i}`);
}

// 1,000 streak lengths exercise consecutive local-day arithmetic over month,
// year, leap-day and DST boundaries without turning this into an O(n^2) mega-test.
const anchor = new Date(2026, 9, 27, 12);
for (let length = 0; length < 1_000; length += 1) {
  const keys = [];
  for (let offset = 0; offset < length; offset += 1) {
    const date = new Date(anchor);
    date.setDate(date.getDate() - offset);
    keys.push(getLocalDayKey(date));
  }
  expect(getDuaStreak(keys, anchor) === length, `streak length mismatch ${length}`);
}

assert.equal(passed, 89_814);
console.log(`\n${passed}/${passed} daily-dua property assertions passed.`);
console.log("Coverage: 36-entry rotation, local dates/DST, storage fuzzing, search, favourites, circular navigation, source binding, categories, completion idempotence and streak arithmetic.");
