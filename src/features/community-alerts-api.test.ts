import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listCommunityAlerts } from "./community-alerts-api";

const validAlert = {
  id: "20000000-0000-4000-8000-000000000001",
  alert_type: "traffic",
  title: "Temporary road advisory",
  body: "Please follow the signed diversion.",
  location_label: "Savile Town",
  starts_at: null,
  expires_at: new Date(Date.now() + 60_000).toISOString(),
  published_at: new Date(Date.now() - 60_000).toISOString(),
  source_label: "Official public notice",
  source_url: "https://www.example.org/notices/road-advisory",
  source_verified_at: new Date(Date.now() - 120_000).toISOString(),
};

function response(body: unknown, ok = true) {
  return new Response(JSON.stringify(body), {
    status: ok ? 200 : 503,
    headers: { "Content-Type": "application/json" },
  });
}

describe("community alerts API", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_publishable_testpublickey789");
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("returns validated, current notices", async () => {
    vi.mocked(fetch).mockResolvedValue(response([validAlert]));
    await expect(listCommunityAlerts()).resolves.toEqual([validAlert]);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/rest/v1/community_alerts?"), expect.objectContaining({ cache: "no-store", redirect: "error" }));
    expect(decodeURIComponent(String(vi.mocked(fetch).mock.calls[0][0]))).toContain("source_label,source_url,source_verified_at");
  });

  it("fails closed when the feed is not configured", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    await expect(listCommunityAlerts()).rejects.toThrow("not configured");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects malformed response rows rather than rendering them", async () => {
    vi.mocked(fetch).mockResolvedValue(response([{ ...validAlert, title: "" }]));
    await expect(listCommunityAlerts()).rejects.toThrow("invalid data");
  });

  it("rejects unsafe source URLs instead of rendering untrusted links", async () => {
    vi.mocked(fetch).mockResolvedValue(response([{ ...validAlert, source_url: "javascript:alert(1)" }]));
    await expect(listCommunityAlerts()).rejects.toThrow("invalid data");
  });

  it("rejects missing source verification metadata", async () => {
    const { source_verified_at: _removed, ...incomplete } = validAlert;
    vi.mocked(fetch).mockResolvedValue(response([incomplete]));
    await expect(listCommunityAlerts()).rejects.toThrow("invalid data");
  });

  it("does not show expired notices even if a server response includes one", async () => {
    vi.mocked(fetch).mockResolvedValue(response([{ ...validAlert, expires_at: new Date(Date.now() - 60_000).toISOString() }]));
    await expect(listCommunityAlerts()).resolves.toEqual([]);
  });

  it("fails closed on HTTP errors", async () => {
    vi.mocked(fetch).mockResolvedValue(response([], false));
    await expect(listCommunityAlerts()).rejects.toThrow("temporarily unavailable");
  });

  it("rejects service role credentials and never attempts a public request", async () => {
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_secret_privatevalue");
    await expect(listCommunityAlerts()).rejects.toThrow("not configured");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects non-HTTPS service configuration", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "http://example.supabase.co");
    await expect(listCommunityAlerts()).rejects.toThrow("not configured");
    expect(fetch).not.toHaveBeenCalled();
  });
});
