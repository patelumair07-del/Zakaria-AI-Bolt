/**
 * v165: verify that date-specific Zakaria prayer questions cannot silently
 * reuse today's official prayer timetable. No network calls or live data.
 */
import assert from "node:assert/strict";
import {
  asksForNonTodayPrayerDate,
  classifyLiveZakariaQuery,
  fetchLiveZakariaContext,
  getLondonDateISO,
} from "../supabase/functions/_shared/official-live-data.ts";

const friday = new Date("2026-11-20T12:00:00.000Z");
let passed = 0;
function check(label, condition) {
  assert.ok(condition, label);
  console.log("PASS v165 " + (++passed) + ": " + label);
}

const sameDay = [
  "Today's Zakaria prayer times",
  "Zakaria prayer times on 2026-11-20",
  "Zakaria Friday 20 November 2026 prayer times",
  "Zakaria Friday 20 Nov 2026 prayer times",
  "Prayer times Friday November 20, 2026",
  "Prayer times 20/11/2026",
  "Prayer times 20-11-2026",
  "Prayer times Friday",
  "Prayer time at 12:30 today",
  "Prayer times 20.11.2026",
  "May I ask about Zakaria prayer times today?",
];
const otherDay = [
  "Zakaria prayer times for 2026-11-21",
  "Zakaria prayer times for 2025-11-20",
  "Zakaria prayer times on 2026-02-30",
  "Zakaria prayer times for 21/11/2026",
  "Zakaria prayer times 21-11-2026",
  "Zakaria prayer times 21 November 2026",
  "Zakaria prayer times 21 Nov",
  "Zakaria prayer times November 21, 2026",
  "Zakaria prayer times next Friday",
  "Zakaria prayer times Friday next week",
  "Zakaria prayer times last Friday",
  "Zakaria prayer times coming Friday",
  "Zakaria prayer times Saturday",
  "Zakaria prayer times tomorrow",
  "Zakaria prayer times in 2 days",
  "Zakaria prayer times three days ago",
  "Zakaria prayer times next month",
  "Zakaria prayer times July 2027",
  "Zakaria prayer times 31 Feb 2026",
  "Zakaria prayer times 2026-11-21 and 2026-11-20",
  "Zakaria prayer times this week",
  "Zakaria prayer times this month",
  "Zakaria prayer times for December",
  "Zakaria prayer times for November 2026",
  "Zakaria prayer times for next 7 days",
  "Zakaria prayer times during May",
];
check("test fixture Friday is anchored to Europe/London", getLondonDateISO(friday) === "2026-11-20");
for (const question of sameDay) {
  check("same-day accepted: " + question, asksForNonTodayPrayerDate(question, friday) === false);
}
for (const question of otherDay) {
  check("other-day rejected: " + question, asksForNonTodayPrayerDate(question, friday) === true);
}
const summerMidnight = new Date("2026-07-01T23:30:00.000Z");
check("UK daylight-saving calendar advances after 23:00 UTC", getLondonDateISO(summerMidnight) === "2026-07-02");
check("London daylight-saving today is accepted", asksForNonTodayPrayerDate("prayer times 2026-07-02", summerMidnight) === false);
check("UTC yesterday in UK summer is rejected", asksForNonTodayPrayerDate("prayer times 2026-07-01", summerMidnight) === true);
check("invalid system date fails closed", asksForNonTodayPrayerDate("today's prayer times", new Date(NaN)) === true);
check("date-specific requests still classify as live-prayer intent", classifyLiveZakariaQuery("What time is Fajr at Zakaria Masjid on 2026-11-21?") === "prayer");
const originalFetch = globalThis.fetch;
let fetches = 0;
try {
  globalThis.fetch = async () => { fetches++; return new Response("<html>not a timetable</html>", {headers:{"content-type":"text/html"}}); };
  const tomorrow = await fetchLiveZakariaContext("What time is Fajr at Zakaria Masjid on 2026-11-21?", friday);
  check("future ISO request gets explicit fail-closed source explanation", tomorrow.startsWith("LIVE OFFICIAL SOURCE CHECK:") && tomorrow.includes("other than today"));
  check("future ISO request does not even fetch today's timetable", fetches === 0);
  const nextFriday = await fetchLiveZakariaContext("What time is Fajr at Zakaria Masjid next Friday?", friday);
  check("next Friday on a Friday is still a different day", nextFriday.includes("other than today") && fetches === 0);
  const today = await fetchLiveZakariaContext("What time is Fajr at Zakaria Masjid on 2026-11-20?", friday);
  check("actual same-day request can attempt official retrieval", fetches === 2 && today.includes("no complete timetable dated"));
} finally {
  globalThis.fetch = originalFetch;
}
console.log("v165 local-date and source safety checks: " + passed + "/" + passed + " passed; synthetic fixtures only.");
