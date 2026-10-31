import { getLondonClockParts, validateJamaatData, type DashboardStatus, type JamaatTimes } from "./dashboard-engine.ts";
import { readBoundedJsonResponse } from "../../../supabase/functions/_shared/bounded-json-response.ts";

export type TimetableSyncSource = "live_api" | "local_cache" | "unavailable";
export interface TimetableSyncState {
  status: DashboardStatus;
  syncSource: TimetableSyncSource;
  checkedAt: string;
  message: string;
}

const CACHE_KEY = "zakaria_timetable_snapshot_v3";
const CACHE_MAX_AGE_MS = 36 * 60 * 60 * 1000;
const MAX_CACHE_CHARS = 8_192;
const REQUEST_TIMEOUT_MS = 4_000;
const TRUSTED_PUBLIC_SOURCES = new Set([
  "https://www.zakaria.org.uk/",
  "https://www.zakariamasjid.org.uk/",
]);
const FRESH_SOURCE_CHECK_MS = 6 * 60 * 60 * 1000;
const MAX_SOURCE_CHECK_TO_FETCH_MS = 10 * 60 * 1000;
const TIMESTAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * Public-site structural evidence is NOT proof of the mosque's endorsement.
 * A third-party or tampered feed must not be able to create arbitrary source
 * labels, stale checks, or a claim of religious certification in the UI.
 */
export function validatePublicZakariaFeed(raw: unknown, now: Date): DashboardStatus {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime()) ||
      !raw || typeof raw !== "object" || Array.isArray(raw)) return { state: "unavailable", reason: "invalid" };
  const value = raw as Record<string, unknown>;
  if (!TRUSTED_PUBLIC_SOURCES.has(value.sourceUrl as string) ||
      value.evidenceKind !== "parsed-public-website-table" ||
      // The published five-prayer table is not evidence of a Jumu'ah time.
      // Even an otherwise well-formed response cannot assert one.
      value.jumuah !== null ||
      value.mosqueApproval !== "not-confirmed" ||
      typeof value.verifiedAt !== "string" || typeof value.fetchedAt !== "string" ||
      !TIMESTAMP_RE.test(value.verifiedAt) || !TIMESTAMP_RE.test(value.fetchedAt)) {
    return { state: "unavailable", reason: "invalid" };
  }
  const validated = validateJamaatData(raw, now.getTime());
  if (validated.state !== "ready") return validated;
  if (!isTodayInLondon(validated.times.serviceDate, now)) return { state: "unavailable", reason: "stale" };
  const verifiedMs = Date.parse(value.verifiedAt);
  const fetchedMs = Date.parse(value.fetchedAt);
  if (now.getTime() - verifiedMs > FRESH_SOURCE_CHECK_MS ||
      fetchedMs - verifiedMs > MAX_SOURCE_CHECK_TO_FETCH_MS) return { state: "unavailable", reason: "stale" };
  const sourceUrl = value.sourceUrl as string;
  return { state: "ready", times: {
    ...validated.times,
    sourceUrl,
    evidenceKind: "parsed-public-website-table",
    mosqueApproval: "not-confirmed",
    // This label is generated locally; never adopt an arbitrary feed label.
    sourceLabel: `Public Zakaria website table (${sourceUrl}) — mosque approval not confirmed`,
  } };
}


/** Recheck a previously accepted feed every time the UI clock advances.
 * A sleeping tab must not keep showing a once-valid but now stale timetable.
 */
export function publicTimetableForDisplay(status: DashboardStatus, now: Date): DashboardStatus {
  return status.state === "ready" ? validatePublicZakariaFeed(status.times, now) : status;
}

/** The production browser must only use the configured Supabase project's own function.
 * Overrides are allowed solely if they resolve to that exact same endpoint.
 * This makes accidentally pointing the UI at a third-party feed fail closed.
 */
export function resolvePublicTimetableEndpoint(supabaseOrigin: unknown, override?: unknown): string {
  if (typeof supabaseOrigin !== "string" || !supabaseOrigin || supabaseOrigin.length > 2048 ||
      supabaseOrigin !== supabaseOrigin.trim()) return "";
  let parsed: URL;
  try { parsed = new URL(supabaseOrigin); } catch { return ""; }
  if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password ||
      parsed.search || parsed.hash || parsed.pathname !== "/" || parsed.port) return "";
  const expected = `${parsed.origin}/functions/v1/zakaria-timetable`;
  if (override === undefined || override === null || override === "") return expected;
  if (typeof override !== "string" || override !== override.trim() || override.length > 2048) return "";
  let candidate: URL;
  try { candidate = new URL(override); } catch { return ""; }
  return candidate.href === expected ? expected : "";
}

function isTodayInLondon(serviceDate: string, now: Date): boolean {
  return getLondonClockParts(now)?.date === serviceDate;
}

/** A cache is only a previously fetched snapshot, never proof of official approval. */
function readVerifiedCache(now: Date, endpoint: string): JamaatTimes | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw || raw.length > MAX_CACHE_CHARS) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const envelope = parsed as Record<string, unknown>;
    if (envelope.version !== 3 || envelope.endpoint !== endpoint ||
        typeof envelope.savedAt !== "string" || !Number.isFinite(Date.parse(envelope.savedAt as string)) ||
        Date.parse(envelope.savedAt as string) > now.getTime() + 5 * 60_000 ||
        now.getTime() - Date.parse(envelope.savedAt as string) > CACHE_MAX_AGE_MS) return null;
    const checked = validatePublicZakariaFeed(envelope.times, now);
    if (checked.state !== "ready" || !isTodayInLondon(checked.times.serviceDate, now)) return null;
    const fetchedAt = Date.parse(checked.times.fetchedAt);
    if (!Number.isFinite(fetchedAt) || now.getTime() - fetchedAt > CACHE_MAX_AGE_MS) return null;
    return checked.times;
  } catch {
    return null;
  }
}

function unavailable(message: string, checkedAt: string): TimetableSyncState {
  return { status: { state: "unavailable", reason: "missing" }, syncSource: "unavailable", checkedAt, message };
}

/**
 * Fetches only from an explicitly configured HTTPS endpoint. Payloads must pass
 * the same source, timestamp, service-date and prayer-time validation as the dashboard.
 * No guessed or hard-coded prayer times are ever used as a fallback.
 */
export async function synchronizeTimetable(apiEndpoint: string, now = new Date()): Promise<TimetableSyncState> {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    return unavailable("The timetable clock is unavailable. No times are shown.", "");
  }
  const checkedAt = now.toISOString();
  const endpoint = apiEndpoint.trim();
  let allowedEndpoint = false;
  try {
    const parsed = new URL(endpoint);
    allowedEndpoint = parsed.protocol === "https:" && Boolean(parsed.hostname) &&
      !parsed.username && !parsed.password && !parsed.hash;
  } catch { /* Unconfigured or malformed endpoint. */ }
  if (!allowedEndpoint) {
    // A blank/unsafe configuration cannot authenticate which prior feed filled the cache.
    return unavailable("Jama’at times are not connected to a configured source. No estimated times are shown.", checkedAt);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
    });
    if (!response.ok) throw new Error(`Timetable endpoint returned HTTP ${response.status}`);
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!/^application\/json(?:\s*;|\s*$)/.test(contentType)) {
      throw new Error("The timetable endpoint did not return a JSON document.");
    }
    // Even an HTTPS endpoint can be compromised or return a broken large body.
    // Keep the request timeout active while reading, and cap response bytes.
    const raw: unknown = await readBoundedJsonResponse(response, 16 * 1024);
    const validated = validatePublicZakariaFeed(raw, now);
    if (validated.state !== "ready" || !isTodayInLondon(validated.times.serviceDate, now)) {
      throw new Error("Timetable payload failed source, freshness, date or structure validation.");
    }
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(CACHE_KEY, JSON.stringify({ version: 3, endpoint, savedAt: checkedAt, times: validated.times }));
      }
    } catch {
      // Storage can be disabled or full; a valid live response remains usable for this session.
    }
    return { status: validated, syncSource: "live_api", checkedAt, message: "Today's public-site timetable passed source, date and freshness checks; mosque approval is not independently confirmed." };
  } catch {
    const cached = readVerifiedCache(now, endpoint);
    return cached
      ? { status: { state: "ready", times: cached }, syncSource: "local_cache", checkedAt, message: "Live sync failed. Showing a previously fetched snapshot for today only; recheck the mosque before relying on it." }
      : unavailable("Live timetable could not be verified, and no valid timetable for today is cached. Check the mosque's official source.", checkedAt);
  } finally {
    clearTimeout(timeout);
  }
}
