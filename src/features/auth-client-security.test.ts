import { describe, expect, it } from "vitest";
import { isPublicSupabaseKey, validateSupabaseBrowserConfig } from "./auth-client-security";

function legacyAnonKey(role: string): string {
  const payload = btoa(JSON.stringify({ role }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${payload}.signature`;
}

describe("public Supabase browser configuration", () => {
  it("accepts a publishable key without exposing secret-key support", () => {
    expect(isPublicSupabaseKey("sb_publishable_example-public-key")).toBe(true);
    expect(isPublicSupabaseKey("sb_secret_example-secret-key")).toBe(false);
  });

  it("accepts only legacy JWT keys whose decoded role is anon", () => {
    expect(isPublicSupabaseKey(legacyAnonKey("anon"))).toBe(true);
    expect(isPublicSupabaseKey(legacyAnonKey("service_role"))).toBe(false);
    expect(isPublicSupabaseKey(legacyAnonKey("authenticated"))).toBe(false);
  });

  it.each([
    null,
    undefined,
    "",
    "not-a-key",
    "header.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature",
    " sb_publishable_example-public-key",
    "sb_secret_example-secret-key",
    "x".repeat(4097),
  ])("rejects invalid or unsafe browser key input: %s", (key) => {
    expect(isPublicSupabaseKey(key)).toBe(false);
  });

  it("normalises a valid HTTPS project URL to its origin", () => {
    expect(validateSupabaseBrowserConfig(
      "https://example.supabase.co/",
      "sb_publishable_example-public-key",
      false,
    )).toEqual({
      url: "https://example.supabase.co",
      key: "sb_publishable_example-public-key",
    });
  });

  it("allows HTTP loopback only in development", () => {
    expect(validateSupabaseBrowserConfig(
      "http://localhost:54321",
      "sb_publishable_example-public-key",
      true,
    ).url).toBe("http://localhost:54321");

    expect(() => validateSupabaseBrowserConfig(
      "http://localhost:54321",
      "sb_publishable_example-public-key",
      false,
    )).toThrow("safely configured");
  });

  it.each([
    "http://example.supabase.co",
    "https://user:pass@example.supabase.co",
    "https://example.supabase.co?redirect=https://evil.example",
    "https://example.supabase.co#fragment",
    "https://example.supabase.co/rest/v1",
    "https://example.supabase.co:8443",
    " https://example.supabase.co",
  ])("rejects unsafe project URL: %s", (url) => {
    expect(() => validateSupabaseBrowserConfig(
      url,
      "sb_publishable_example-public-key",
      false,
    )).toThrow("safely configured");
  });

  it("rejects oversized and non-string URLs and keys", () => {
    expect(() => validateSupabaseBrowserConfig(
      "https://example.supabase.co",
      { secret: true },
      false,
    )).toThrow("safely configured");

    expect(() => validateSupabaseBrowserConfig(
      "https://example.supabase.co/" + "x".repeat(2048),
      "sb_publishable_example-public-key",
      false,
    )).toThrow("safely configured");
  });
});
