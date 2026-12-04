import { describe, expect, it } from "vitest";
import { FOCUS_MINUTES, durationMs, elapsedMs, remainingMs, clockLabel } from "./focus-timer";
describe("private focus timer", () => {
  it("offers short pressure-free sessions", () => expect(FOCUS_MINUTES).toEqual([5,10,15,25]));
  it.each([[5,300000],[10,600000],[15,900000],[25,1500000]] as const)("converts %i minutes to %i ms", (m,v) => expect(durationMs(m)).toBe(v));
  it("stays monotonic across bad inputs", () => {
    expect(elapsedMs(3000,1200)).toBe(0);
    expect(elapsedMs(Number.NaN,100)).toBe(0);
    expect(elapsedMs(0,2500)).toBe(2500);
  });
  it("never reports negative time on an overrun", () => {
    expect(remainingMs(1000,500,800)).toBe(0);
    expect(remainingMs(60000,30000,0)).toBe(30000);
  });
  it("rounds up remaining seconds for a useful time display", () => {
    expect(clockLabel(600000)).toBe("10:00");
    expect(clockLabel(1001)).toBe("00:02");
    expect(clockLabel(999)).toBe("00:01");
    expect(clockLabel(0)).toBe("00:00");
  });
  it("never renders non-finite durations or clock labels", () => {
    expect(remainingMs(Number.NaN, 0)).toBe(0);
    expect(remainingMs(60_000, Number.NaN)).toBe(60_000);
    expect(remainingMs(60_000, 0, Number.POSITIVE_INFINITY)).toBe(60_000);
    expect(clockLabel(Number.NaN)).toBe("00:00");
    expect(clockLabel(Number.POSITIVE_INFINITY)).toBe("00:00");
  });
  it("does not infer study success from elapsed time", () => {
    expect(remainingMs(durationMs(5),durationMs(5))).toBe(0);
  });
});
