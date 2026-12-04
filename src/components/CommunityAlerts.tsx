import { useEffect, useMemo, useRef, useState } from "react";
import { listCommunityAlerts, type CommunityAlert, type CommunityAlertType } from "../features/community-alerts-api";

const LABELS: Record<CommunityAlertType, string> = {
  janazah: "Janazah",
  traffic: "Traffic",
  parking: "Parking",
  community: "Community",
};
type AlertFilter = "all" | CommunityAlertType;

export function CommunityAlerts() {
  const [alerts, setAlerts] = useState<CommunityAlert[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [filter, setFilter] = useState<AlertFilter>("all");
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [refreshNumber, setRefreshNumber] = useState(0);
  const requestNumber = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = ++requestNumber.current;
    setState("loading");
    listCommunityAlerts(controller.signal).then((items) => {
      if (!controller.signal.aborted && requestId === requestNumber.current) {
        setAlerts(items);
        setLastChecked(new Date().toISOString());
        setState("ready");
      }
    }).catch(() => {
      if (!controller.signal.aborted && requestId === requestNumber.current) {
        setAlerts([]);
        setLastChecked(new Date().toISOString());
        setState("unavailable");
      }
    });
    return () => controller.abort();
  }, [refreshNumber]);

  const visibleAlerts = useMemo(
    () => filter === "all" ? alerts : alerts.filter((alert) => alert.alert_type === filter),
    [alerts, filter],
  );

  return (
    <section className="community-alerts-section" aria-labelledby="community-alerts-heading">
      <div className="community-alerts-inner">
        <p className="community-alerts-eyebrow">Local notices</p>
        <h2 id="community-alerts-heading">Community updates</h2>
        <p className="community-alerts-intro">Published notices include source details recorded during moderation. This does not independently prove a notice is true or official. This feed is not an emergency service.</p>
        <div className="community-alert-controls">
          <label htmlFor="community-alert-filter">Filter notices</label>
          <select id="community-alert-filter" value={filter} onChange={(event) => setFilter(event.target.value as AlertFilter)}>
            <option value="all">All categories</option>
            {Object.entries(LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
          <button type="button" className="community-alert-refresh" onClick={() => setRefreshNumber((n) => n + 1)} disabled={state === "loading"}>
            {state === "loading" ? "Checking…" : "Refresh notices"}
          </button>
        </div>
        {lastChecked && <p className="community-alert-last-checked">Last checked {new Date(lastChecked).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>}
        {state === "loading" && <p className="community-alerts-status" role="status">Checking for current notices…</p>}
        {state === "unavailable" && <p className="community-alerts-status" role="status">Live notices are unavailable right now. No cached or unverified announcements are shown. Try refreshing in a moment.</p>}
        {state === "ready" && alerts.length === 0 && <p className="community-alerts-status" role="status">There are no published notices to show right now.</p>}
        {state === "ready" && alerts.length > 0 && visibleAlerts.length === 0 && <p className="community-alerts-status" role="status">There are no current {LABELS[filter as CommunityAlertType].toLowerCase()} notices.</p>}
        {state === "ready" && visibleAlerts.length > 0 && (
          <ul className="community-alerts-list" aria-live="polite">
            {visibleAlerts.map((alert) => (
              <li className="community-alert-card" key={alert.id}>
                <div className="community-alert-meta">
                  <span className={`community-alert-type community-alert-type-${alert.alert_type}`}>{LABELS[alert.alert_type]}</span>
                  {alert.location_label && <span>{alert.location_label}</span>}
                </div>
                <h3>{alert.title}</h3>
                <p>{alert.body}</p>
                {alert.starts_at && <p className="community-alert-expiry">Started {new Date(alert.starts_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>}
                {alert.expires_at && <p className="community-alert-expiry">Expires {new Date(alert.expires_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>}
                <p className="community-alert-expiry">Published {new Date(alert.published_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
                <p className="community-alert-expiry">Source recorded: {alert.source_url ? <a href={alert.source_url} target="_blank" rel="noopener noreferrer">{alert.source_label}</a> : alert.source_label}</p>
                <p className="community-alert-expiry">Source check recorded {new Date(alert.source_verified_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
