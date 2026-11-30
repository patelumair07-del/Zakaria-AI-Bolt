import { publicRestConfig, boundedPublicRest, readPublicRestJson } from "./public-rest-client.ts";
export type CommunityAlertType = "janazah" | "traffic" | "parking" | "community";

export interface CommunityAlert {
  id: string;
  alert_type: CommunityAlertType;
  title: string;
  body: string;
  location_label: string | null;
  starts_at: string | null;
  expires_at: string | null;
  published_at: string;
  source_label: string;
  source_url: string | null;
  source_verified_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSafeHttpsSource(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

function parseAlert(value: unknown): CommunityAlert | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id) ||
    !["janazah", "traffic", "parking", "community"].includes(String(value.alert_type)) ||
    typeof value.title !== "string" || !value.title.trim() || value.title.length > 120 ||
    typeof value.body !== "string" || !value.body.trim() || value.body.length > 2000 ||
    !(value.location_label === null || (typeof value.location_label === "string" && value.location_label.length <= 120)) ||
    !(value.starts_at === null || (typeof value.starts_at === "string" && Number.isFinite(Date.parse(value.starts_at)))) ||
    !(value.expires_at === null || (typeof value.expires_at === "string" && Number.isFinite(Date.parse(value.expires_at)))) ||
    typeof value.published_at !== "string" || !Number.isFinite(Date.parse(value.published_at)) ||
    typeof value.source_label !== "string" || !value.source_label.trim() || value.source_label.length > 120 ||
    !(value.source_url === null || (typeof value.source_url === "string" && value.source_url.length <= 2048 && isSafeHttpsSource(value.source_url))) ||
    typeof value.source_verified_at !== "string" || !Number.isFinite(Date.parse(value.source_verified_at))
  ) return null;

  return {
    id: value.id,
    alert_type: value.alert_type as CommunityAlertType,
    title: value.title.trim(),
    body: value.body.trim(),
    location_label: typeof value.location_label === "string" ? value.location_label.trim() : null,
    starts_at: typeof value.starts_at === "string" ? value.starts_at : null,
    expires_at: typeof value.expires_at === "string" ? value.expires_at : null,
    published_at: value.published_at,
    source_label: value.source_label.trim(),
    source_url: typeof value.source_url === "string" ? value.source_url : null,
    source_verified_at: value.source_verified_at,
  };
}

export async function listCommunityAlerts(signal?: AbortSignal): Promise<CommunityAlert[]> {
  let base: {url: string; key: string};
  try {
    base = publicRestConfig(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, import.meta.env.DEV === true);
  } catch {
    throw new Error("Community alerts are not configured.");
  }

  const now = new Date().toISOString();
  const query = new URLSearchParams({
    select: "id,alert_type,title,body,location_label,starts_at,expires_at,published_at,source_label,source_url,source_verified_at",
    status: "eq.published",
    published_at: `lte.${now}`,
    order: "published_at.desc",
    limit: "20",
  });
  // Supabase PostgREST OR groups keep undated notices visible without
  // allowing future notices or expired notices into the client list.
  query.set("and", `(or(starts_at.is.null,starts_at.lte.${now}),or(expires_at.is.null,expires_at.gt.${now}))`);

  try {
    return await boundedPublicRest(`${base.url}/rest/v1/community_alerts?${query.toString()}`, {
      headers: { apikey: base.key, Accept: "application/json" },
    }, async (response) => {
      if (!response.ok) throw new Error("Community alerts are temporarily unavailable.");
      const body: unknown = await readPublicRestJson(response, 64 * 1024);
      if (!Array.isArray(body) || body.length > 20) throw new Error("Community alerts returned invalid data.");
      const alerts = body.map(parseAlert);
      if (alerts.some((alert) => alert === null)) throw new Error("Community alerts returned invalid data.");
      return (alerts as CommunityAlert[]).filter((alert) => {
        const published = Date.parse(alert.published_at);
        const starts = alert.starts_at ? Date.parse(alert.starts_at) : Number.NEGATIVE_INFINITY;
        const expires = alert.expires_at ? Date.parse(alert.expires_at) : Number.POSITIVE_INFINITY;
        const current = Date.now();
        return published <= current && starts <= current && expires > current;
      });
    }, { signal, timeoutMs: 6_500 });
  } catch (error) {
    if (signal?.aborted) throw new Error("Community alerts request cancelled.");
    // Never reuse stale notices or invent a fallback announcement.
    if (error instanceof Error && error.message === "Community alerts returned invalid data.") throw error;
    throw new Error("Community alerts are temporarily unavailable.");
  }

}
