import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createCoalescedTimetableLoader,
  handleTimetableRequest,
  timetableToDashboard,
} from "../supabase/functions/zakaria-timetable-staging/index.ts";

const now = new Date("2026-11-28T12:00:00.000Z");
const fixture = {
  date: "2026-11-28",
  sourceUrl: "https://www.zakaria.org.uk/",
  rows: [
    { name: "Fajr", begins: "05:30", jamaat: "06:00" },
    { name: "Zuhr", begins: "12:00", jamaat: "12:30" },
    { name: "Asr", begins: "14:30", jamaat: "15:00" },
    { name: "Maghrib", begins: "16:00", jamaat: "16:10" },
    { name: "Isha", begins: "18:30", jamaat: "19:00" },
  ],
};

test("staging timetable emits the exact unapproved evidence contract", async () => {
  const response = await handleTimetableRequest(
    new Request("https://local.test/functions/v1/zakaria-timetable-staging"),
    async () => fixture,
    now,
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^application\/json/);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  const body = await response.json();
  assert.deepEqual(Object.keys(body).sort(), [
    "asr", "evidenceKind", "fajr", "fetchedAt", "isha", "jumuah",
    "maghrib", "mosqueApproval", "serviceDate", "sourceLabel",
    "sourceUrl", "verifiedAt", "zuhr",
  ].sort());
  assert.equal(body.serviceDate, "2026-11-28");
  assert.equal(body.sourceUrl, fixture.sourceUrl);
  assert.equal(body.evidenceKind, "parsed-public-website-table");
  assert.equal(body.mosqueApproval, "not-confirmed");
  assert.equal(body.verifiedAt, now.toISOString());
  assert.equal(body.fetchedAt, now.toISOString());
  assert.equal(body.fajr, "06:00");
  assert.equal(body.zuhr, "12:30");
  assert.equal(body.asr, "15:00");
  assert.equal(body.maghrib, "16:10");
  assert.equal(body.isha, "19:00");
  assert.equal(body.jumuah, null);
  assert.doesNotMatch(body.sourceLabel, /approved/i);
});

test("invalid, stale, incomplete and non-allowlisted source data fails closed", () => {
  assert.equal(timetableToDashboard(fixture, new Date("invalid")), null);
  assert.equal(timetableToDashboard({ ...fixture, date: "2026-11-27" }, now), null);
  assert.equal(timetableToDashboard({ ...fixture, sourceUrl: "https://evil.example/" }, now), null);
  assert.equal(timetableToDashboard({
    ...fixture,
    rows: fixture.rows.filter((row) => row.name !== "Asr"),
  }, now), null);
  assert.equal(timetableToDashboard({
    ...fixture,
    rows: [...fixture.rows, { name: "Asr", jamaat: "15:05" }],
  }, now), null);
  assert.equal(timetableToDashboard({
    ...fixture,
    rows: fixture.rows.map((row) => row.name === "Fajr" ? { ...row, jamaat: "25:99" } : row),
  }, now), null);
});

test("HTTP handler rejects unsupported methods and missing source evidence", async () => {
  const options = await handleTimetableRequest(
    new Request("https://local.test/", { method: "OPTIONS" }),
    async () => fixture,
    now,
  );
  assert.equal(options.status, 204);
  const post = await handleTimetableRequest(
    new Request("https://local.test/", { method: "POST", body: "x" }),
    async () => fixture,
    now,
  );
  assert.equal(post.status, 405);
  const unavailable = await handleTimetableRequest(
    new Request("https://local.test/"),
    async () => null,
    now,
  );
  assert.equal(unavailable.status, 503);
  assert.equal("fajr" in await unavailable.json(), false);
});

test("coalesced cache preserves original verification time and avoids duplicate fetches", async () => {
  let calls = 0;
  const loader = createCoalescedTimetableLoader(async () => {
    calls += 1;
    return fixture;
  }, 120_000, 15_000);
  const first = await loader(now);
  const later = await loader(new Date(now.getTime() + 60_000));
  assert.equal(calls, 1);
  assert.equal(first?.date, fixture.date);
  assert.equal(later?.date, fixture.date);
  const response = await handleTimetableRequest(
    new Request("https://local.test/"),
    loader,
    new Date(now.getTime() + 60_000),
  );
  const body = await response.json();
  assert.equal(body.verifiedAt, now.toISOString());
  assert.equal(body.fetchedAt, now.toISOString());
});
