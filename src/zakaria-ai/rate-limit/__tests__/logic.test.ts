import { describe, it, expect } from "vitest";
import {
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,
  getWindowStart,
  isAllowed,
  extractClientIp,
  simulateRateLimitSequence,
} from "../logic";

describe("getWindowStart", () => {
  it("returns the start of the current 60-second window", () => {
    expect(getWindowStart(0)).toBe(0);
    expect(getWindowStart(59_999)).toBe(0);
    expect(getWindowStart(60_000)).toBe(60_000);
    expect(getWindowStart(119_999)).toBe(60_000);
    expect(getWindowStart(120_000)).toBe(120_000);
  });

  it("aligns all timestamps in the same window to the same value", () => {
    const ts1 = 1_020_000;
    const ts2 = 1_040_000;
    const ts3 = 1_079_999;
    const w1 = getWindowStart(ts1);
    const w2 = getWindowStart(ts2);
    const w3 = getWindowStart(ts3);
    expect(w1).toBe(w2);
    expect(w2).toBe(w3);
    expect(w1).toBe(1_020_000);
  });

  it("moves to a new window when crossing the boundary", () => {
    const before = getWindowStart(1_079_999);
    const after = getWindowStart(1_080_000);
    expect(before).not.toBe(after);
    expect(after - before).toBe(RATE_LIMIT_WINDOW_MS);
  });
});

describe("isAllowed", () => {
  it("allows requests at or below the limit", () => {
    expect(isAllowed(1)).toBe(true);
    expect(isAllowed(5)).toBe(true);
    expect(isAllowed(10)).toBe(true);
  });

  it("rejects requests above the limit", () => {
    expect(isAllowed(11)).toBe(false);
    expect(isAllowed(20)).toBe(false);
    expect(isAllowed(100)).toBe(false);
  });

  it("respects a custom max", () => {
    expect(isAllowed(3, 5)).toBe(true);
    expect(isAllowed(6, 5)).toBe(false);
  });
});

describe("extractClientIp", () => {
  function makeHeaders(map: Record<string, string>): { get(name: string): string | null } {
    return {
      get(name: string): string | null {
        return map[name.toLowerCase()] ?? null;
      },
    };
  }

  it("rejects multi-hop x-forwarded-for chains", () => {
    const headers = makeHeaders({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" });
    expect(extractClientIp(headers, true)).toBeNull();
  });

  it("rejects whitespace-padded forwarding chains", () => {
    const headers = makeHeaders({ "x-forwarded-for": "  203.0.113.5  , 10.0.0.1" });
    expect(extractClientIp(headers, true)).toBeNull();
  });

  it("falls back to x-real-ip when x-forwarded-for is absent", () => {
    const headers = makeHeaders({ "x-real-ip": "198.51.100.3" });
    expect(extractClientIp(headers, true)).toBe("198.51.100.3");
  });

  it("returns null when no usable IP headers are present", () => {
    const headers = makeHeaders({});
    expect(extractClientIp(headers, true)).toBeNull();
  });

  it("ignores a blank forwarded header and falls back to x-real-ip", () => {
    const headers = makeHeaders({
      "x-forwarded-for": "  ",
      "x-real-ip": " 198.51.100.4 ",
    });
    expect(extractClientIp(headers, true)).toBe("198.51.100.4");
  });

  it("returns null when IP headers are present but blank", () => {
    const headers = makeHeaders({
      "x-forwarded-for": " , ",
      "x-real-ip": "   ",
    });
    expect(extractClientIp(headers, true)).toBeNull();
  });

  it("prefers x-forwarded-for over x-real-ip", () => {
    const headers = makeHeaders({
      "x-forwarded-for": "203.0.113.5",
      "x-real-ip": "198.51.100.3",
    });
    expect(extractClientIp(headers, true)).toBe("203.0.113.5");
  });
});

describe("forwarded address trust is explicit", () => {
  it("does not trust forwarding headers when omitted", () => {
    expect(extractClientIp({get: key => key === "x-forwarded-for" ? "203.0.113.5" : null})).toBeNull();
  });
  it("rejects arbitrary, malformed and out-of-range IP values", () => {
    for (const candidate of ["unknown", "999.0.0.1", "192.168.01.1", "203.0.113.5:80", "2001:db8::1%eth0", "bad.invalid"]) {
      expect(extractClientIp({get: key => key === "x-forwarded-for" ? candidate : null}, true)).toBeNull();
    }
  });
});

describe("simulateRateLimitSequence", () => {
  it("allows the first 10 requests and rejects the 11th", () => {
    const counts = Array.from({ length: 15 }, (_, i) => i + 1);
    const results = simulateRateLimitSequence(counts);
    expect(results.slice(0, 10)).toEqual(Array(10).fill(true));
    expect(results.slice(10)).toEqual(Array(5).fill(false));
  });

  it("allows all requests when count never exceeds the limit", () => {
    const counts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const results = simulateRateLimitSequence(counts);
    expect(results.every((r) => r === true)).toBe(true);
  });

  it("rejects all requests when count always exceeds the limit", () => {
    const counts = [11, 12, 13, 50, 100];
    const results = simulateRateLimitSequence(counts);
    expect(results.every((r) => r === false)).toBe(true);
  });

  it("respects custom limits", () => {
    const counts = [1, 2, 3, 4, 5];
    const results = simulateRateLimitSequence(counts, 3);
    expect(results).toEqual([true, true, true, false, false]);
  });
});

describe("Rate limit configuration constants", () => {
  it("uses a 60-second window", () => {
    expect(RATE_LIMIT_WINDOW_MS).toBe(60_000);
  });

  it("allows 10 requests per window", () => {
    expect(RATE_LIMIT_MAX_REQUESTS).toBe(10);
  });
});
