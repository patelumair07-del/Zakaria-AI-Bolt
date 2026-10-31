/**
 * Read-only, no-auth public dashboard feed. Never invent prayer/Jumu'ah times.
 * Source is restricted in _shared/official-live-data.ts to two public mosque
 * websites. Both have to be approved by mosque trustees before public release.
 */
import { fetchTodayPrayerTimetable, getLondonDateISO, type LivePrayerTimetable } from "../_shared/official-live-data.ts";

type TimetableReply = {
  serviceDate: string;
  sourceLabel: string;
  sourceUrl: string;
  evidenceKind: "parsed-public-website-table";
  mosqueApproval: "not-confirmed";
  verifiedAt: string;
  fetchedAt: string;
  fajr: string;
  zuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  jumuah: null;
};

// The upstream fetch can be shared between requests. Keep its original
// verification instant attached to the exact fetched snapshot rather than
// falsely claiming each cache hit fetched the mosque website again.
const checkedAtBySnapshot = new WeakMap<LivePrayerTimetable, string>();

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type",
  "Access-Control-Max-Age": "600",
};
const RESPONSE_HEADERS = {
  ...CORS,
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

function reply(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: RESPONSE_HEADERS });
}
function normalizedTime(raw: string | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase().replace(/\./g, ":");
  const twelve = /^(0?[1-9]|1[0-2]):([0-5]\d)\s*(am|pm)$/.exec(value);
  if (twelve) {
    const hr = (Number(twelve[1]) % 12) + (twelve[3] === "pm" ? 12 : 0);
    return `${String(hr).padStart(2, "0")}:${twelve[2]}`;
  }
  const twentyFour = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value);
  return twentyFour ? `${twentyFour[1].padStart(2, "0")}:${twentyFour[2]}` : null;
}

/** Pure conversion function so it can be tested without deploying an Edge runtime. */
export function timetableToDashboard(timetable: LivePrayerTimetable, now: Date): TimetableReply | null {
  if (!Number.isFinite(now.getTime()) || timetable.date !== getLondonDateISO(now) ||
      !["https://www.zakaria.org.uk/", "https://www.zakariamasjid.org.uk/"].includes(timetable.sourceUrl)) return null;
  const output: Record<string, string> = {};
  for (const key of ["fajr", "zuhr", "asr", "maghrib", "isha"] as const) {
    const rows = timetable.rows.filter((row) => row.name.toLowerCase() === key);
    if (rows.length !== 1) return null;
    const time = normalizedTime(rows[0].jamaat);
    if (!time) return null;
    output[key] = time;
  }
  const checkedAt = checkedAtBySnapshot.get(timetable) ?? now.toISOString();
  const checkedAtMs = Date.parse(checkedAt);
  // Refuse anomalous/future or aged cache snapshots rather than refreshing
  // the timestamp without doing an upstream check.
  if (!Number.isFinite(checkedAtMs) || checkedAtMs > now.getTime() + 5 * 60_000 ||
      now.getTime() - checkedAtMs > 6 * 60 * 60_000) return null;
  return {
    serviceDate: timetable.date,
    sourceLabel: `Public Zakaria timetable (${timetable.sourceUrl}) — mosque approval not established`,
    sourceUrl: timetable.sourceUrl,
    evidenceKind: "parsed-public-website-table",
    mosqueApproval: "not-confirmed",
    verifiedAt: checkedAt, // structural validation at retrieval, not religious endorsement
    fetchedAt: checkedAt,
    fajr: output.fajr,
    zuhr: output.zuhr,
    asr: output.asr,
    maghrib: output.maghrib,
    isha: output.isha,
    jumuah: null, // website's daily table has no separately confirmed Jumu'ah time
  };
}

/**
 * Best-effort per-isolate upstream load protection. Public viewers should not
 * each trigger another request to the mosque. Share concurrent fetches, cache
 * a valid *same-day* timetable briefly, and use a shorter fail-closed backoff.
 * This is NOT a global DDoS control: deploy gateway rate limiting as well.
 */
export function createCoalescedTimetableLoader(
  upstream: (now: Date) => Promise<LivePrayerTimetable | null>,
  successTtlMs = 120_000,
  failureTtlMs = 15_000,
): (now: Date) => Promise<LivePrayerTimetable | null> {
  let lastDate = "";
  let expiry = 0;
  let lastValue: LivePrayerTimetable | null = null;
  let inFlight: Promise<LivePrayerTimetable | null> | null = null;
  let flightDate = "";
  let version = 0;
  return async (now: Date) => {
    const timestamp = now.getTime();
    if (!Number.isFinite(timestamp)) return null;
    const day = getLondonDateISO(now);
    if (lastDate === day && timestamp < expiry) return lastValue;
    if (inFlight && flightDate === day) return inFlight;
    const currentVersion = ++version;
    flightDate = day;
    const task = (async () => {
      let result: LivePrayerTimetable | null = null;
      try { result = await upstream(now); } catch { /* no guessed fallback */ }
      if (result?.date !== day) result = null;
      if (result) {
        // Copy before stamping. Never mutate a response object owned by the
        // upstream helper or another overlapping request.
        result = { ...result, rows: result.rows.map((row) => ({ ...row })) };
        checkedAtBySnapshot.set(result, now.toISOString());
      }
      if (currentVersion === version) {
        lastDate = day;
        expiry = timestamp + (result ? successTtlMs : failureTtlMs);
        lastValue = result;
      }
      return result;
    })();
    inFlight = task;
    try { return await task; }
    finally { if (inFlight === task) inFlight = null; }
  };
}

const loadPublicTimetable = createCoalescedTimetableLoader(fetchTodayPrayerTimetable);

/** Extracted for deterministic handler tests with injected source fetch. */
export async function handleTimetableRequest(
  request: Request,
  getTimetable: (now: Date) => Promise<LivePrayerTimetable | null> = loadPublicTimetable,
  now = new Date(),
): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "GET") return reply({ error: "Method not allowed" }, 405);
  if (request.headers.get("content-length") && request.headers.get("content-length") !== "0") {
    return reply({ error: "Request body not accepted" }, 400);
  }
  try {
    const timetable = await getTimetable(now);
    const safe = timetable && timetableToDashboard(timetable, now);
    if (!safe) return reply({ error: "No complete current-date Zakaria timetable could be verified; no times supplied" }, 503);
    return reply(safe, 200);
  } catch {
    return reply({ error: "Current public timetable is unavailable" }, 503);
  }
}

if ((import.meta as ImportMeta & { main?: boolean }).main) Deno.serve((request: Request) => handleTimetableRequest(request));
