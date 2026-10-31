import { describe, expect, it } from "vitest";
import { getClientIdentifier } from "../../../../supabase/functions/_shared/client-identifier";

describe("edge client identifier", () => {
  it("rejects multi-hop forwarded addresses even with configured trust", () => {
    const request = new Request("https://example.test", {
      headers: { "x-forwarded-for": "203.0.113.8, 10.0.0.1" },
    });
    expect(getClientIdentifier(request, true)).toBeNull();
    expect(getClientIdentifier(request)).toBeNull();
  });

  it("refuses x-real-ip fallback when forwarded header is present but blank", () => {
    const request = new Request("https://example.test", {
      headers: { "x-forwarded-for": "  ", "x-real-ip": " 203.0.113.9 " },
    });
    expect(getClientIdentifier(request, true)).toBeNull();
  });

  it("returns null rather than grouping unidentified callers together", () => {
    const request = new Request("https://example.test");
    expect(getClientIdentifier(request)).toBeNull();
  });
});
