import { useCallback, useEffect, useRef, useState } from "react";
import { getLondonClockParts, getNextJamaat } from "../features/dashboard/dashboard-engine";
import { publicTimetableForDisplay, resolvePublicTimetableEndpoint, synchronizeTimetable, type TimetableSyncState } from "../features/dashboard/timetable-sync";

const OFFICIAL_MASJID_SITE = "https://www.zakariamasjid.org.uk/";
const REFRESH_MS = 10 * 60 * 1000;

export function JamaatDashboard() {
  const [sync, setSync] = useState<TimetableSyncState | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncInFlightRef = useRef(false);
  const [now, setNow] = useState(() => new Date());
  const performSync = useCallback(async () => {
    // Prevent overlapping manual retries and interval refreshes.
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    setIsSyncing(true);
    try {
      const explicit = (import.meta.env.VITE_ZAKARIA_TIMETABLE_API as string | undefined)?.trim();
      const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
      const endpoint = resolvePublicTimetableEndpoint(supabaseUrl, explicit);
      const result = await synchronizeTimetable(endpoint);
      setSync(result);
    } catch {
      // Keep failures unavailable rather than inventing or retaining unverified times.
      setSync({ status: { state: "unavailable", reason: "missing" }, syncSource: "unavailable", checkedAt: new Date().toISOString(), message: "The timetable source could not be checked. Please use the official website." });
    } finally {
      syncInFlightRef.current = false;
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    void performSync();
    const syncInterval = window.setInterval(() => void performSync(), REFRESH_MS);
    const clockInterval = window.setInterval(() => setNow(new Date()), 30_000);
    return () => {
      window.clearInterval(syncInterval);
      window.clearInterval(clockInterval);
    };
  }, [performSync]);

  // Never render yesterday's stored timetable after the UK-local date changes,
  // even in the minutes before the next network refresh completes.
  const syncedStatus = sync?.status ?? { state: "unavailable" as const, reason: "missing" as const };
  const ukClock = getLondonClockParts(now);
  const expiredOnScreen = syncedStatus.state === "ready" && syncedStatus.times.serviceDate !== ukClock?.date;
  const status = expiredOnScreen ? { state: "unavailable" as const, reason: "stale" as const } : publicTimetableForDisplay(syncedStatus, now);
  const expiredVerificationOnScreen = syncedStatus.state === "ready" && status.state !== "ready" && !expiredOnScreen;
  const next = getNextJamaat(status, now);
  const sourceLabel = expiredOnScreen ? "Outdated — recheck needed" : sync?.syncSource === "live_api" ? "Configured live feed (not independently certified)" : sync?.syncSource === "local_cache" ? "Earlier cached snapshot (not reverified)" : "Unavailable";
  const londonDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const dateParts = Object.fromEntries(londonDate.map((part) => [part.type, part.value]));
  const serviceDate = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
  const [serviceYear, serviceMonth, serviceDay] = serviceDate.split("-").map(Number);
  const isFridayInLondon = new Date(Date.UTC(serviceYear, serviceMonth - 1, serviceDay)).getUTCDay() === 5;

  return (
    <section className="jamaat-dashboard-section" aria-labelledby="jamaat-dashboard-heading">
      <div className="jamaat-dashboard-inner">
        <p className="jamaat-dashboard-eyebrow">Prayer & local conditions</p>
        <h2 id="jamaat-dashboard-heading">Zakaria Masjid dashboard</h2>
        {!sync ? (
          <div className="jamaat-dashboard-status" role="status" aria-live="polite" aria-busy="true">
            <strong>Checking timetable source…</strong>
            <p>No prayer times are shown until the configured feed and today’s date pass validation; this does not certify source authenticity.</p>
          </div>
        ) : status.state !== "ready" ? (
          <div className="jamaat-dashboard-status" role="status" aria-live="polite">
            <strong>Official Jama’at times aren’t available in this dashboard.</strong>
            <p>{expiredOnScreen ? "The stored timetable belongs to a previous UK date. It has been hidden until a current feed response is received." : expiredVerificationOnScreen ? "The previous source check has expired. Times are hidden until a fresh source verification succeeds." : sync.message}</p>
            <a href={OFFICIAL_MASJID_SITE} target="_blank" rel="noreferrer">Visit Zakaria Masjid’s website</a>
            <button type="button" onClick={() => void performSync()} disabled={isSyncing}>{isSyncing ? "Checking…" : "Try again"}</button>
          </div>
        ) : (
          <>
            <p className="jamaat-dashboard-source">Public website evidence (not mosque approval): {status.times.sourceLabel}</p>
            {status.times.sourceUrl && <p className="jamaat-dashboard-footnote">Source page: <a href={status.times.sourceUrl} target="_blank" rel="noopener noreferrer">View public timetable website</a></p>}
            <p className="jamaat-dashboard-footnote">For {status.times.serviceDate} (London). Fetched {new Date(status.times.fetchedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" })}.</p>
            <button type="button" onClick={() => void performSync()} disabled={isSyncing}>{isSyncing ? "Checking…" : "Refresh timetable"}</button>
            {sync.syncSource === "local_cache" && <p className="jamaat-dashboard-footnote" role="status">Offline snapshot — the live feed could not be reached. This copy may be outdated or altered. Confirm with the mosque before relying on it.</p>}
            <dl className="jamaat-times-grid">
              {(["fajr", "zuhr", "asr", "maghrib", "isha", ...(isFridayInLondon ? ["jumuah" as const] : [])] as const).map((prayer) => (
                <div className="jamaat-time-card" key={prayer}>
                  <dt>{prayer === "jumuah" ? "Jumu’ah (Friday)" : prayer === "zuhr" && isFridayInLondon ? "Zuhr (daily table; Friday service unconfirmed)" : prayer[0].toUpperCase() + prayer.slice(1)}</dt>
                  <dd>{status.times[prayer] ?? "Not published — check with the mosque"}</dd>
                </div>
              ))}
            </dl>
            {isFridayInLondon && !status.times.jumuah && <p className="jamaat-dashboard-footnote" role="note">The source did not publish a separate Jumu’ah time. Please confirm directly with the mosque; The daily Zuhr entry does not establish a Friday Zuhr congregation and is excluded from the next-Jama’at countdown.</p>}
            {next && <p className="jamaat-dashboard-footnote" role="status">Next Jama’at: {next.prayer === "jumuah" ? "Jumu’ah" : next.prayer} at {next.time} — about {next.minutesUntil} minutes remaining.</p>}
            {!next && <p className="jamaat-dashboard-footnote">No further congregation time is listed for today.</p>}
          </>
        )}
        <div className="jamaat-dashboard-footnote" aria-live="polite">
          <span>Sync source: <strong>{sourceLabel}</strong></span>{" · "}
          <span>Last checked: {sync ? new Date(sync.checkedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }) : isSyncing ? "Checking…" : "Not checked yet"}</span>
        </div>
        <div className="jamaat-weather-status" role="status">
          <strong>Weather advisory</strong>
          <p>A verified local weather feed is not connected. No weather warning is being issued.</p>
        </div>
        <p className="jamaat-dashboard-footnote">Prayer times are shown only when the configured feed passes date and data validation; that does not independently establish mosque endorsement or accuracy. This panel is not an emergency or live-condition monitoring service.</p>
      </div>
    </section>
  );
}
