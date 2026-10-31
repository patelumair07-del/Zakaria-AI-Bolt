import { describe, expect, it } from "vitest";
import { evaluateWeather, getLondonClockParts, getNextJamaat, validateJamaatData } from "./dashboard-engine";

const NOW = Date.parse("2026-10-25T12:00:00Z");
const valid = {
  serviceDate: "2026-10-25",
  sourceLabel: "Approved Zakaria Masjid timetable",
  verifiedAt: "2026-10-25T09:00:00Z",
  fetchedAt: "2026-10-25T11:45:00Z",
  fajr: "05:30", zuhr: "12:30", asr: "15:00", maghrib: "17:45", isha: "19:00", jumuah: "13:00",
};

describe("dashboard fail-closed engine", () => {
  it("does not invent fallback prayer times", () => {
    expect(validateJamaatData(null, NOW)).toEqual({ state: "unavailable", reason: "missing" });
    expect(validateJamaatData({ fajr: "06:00" }, NOW).state).toBe("unavailable");
  });

  it("rejects invalid times and stale feeds", () => {
    expect(validateJamaatData({ ...valid, fajr: "25:90" }, NOW)).toEqual({ state: "unavailable", reason: "invalid" });
    expect(validateJamaatData({ ...valid, fetchedAt: "2026-10-20T00:00:00Z" }, NOW)).toEqual({ state: "unavailable", reason: "stale" });
    expect(validateJamaatData({ ...valid, verifiedAt: "2026-10-25T11:55:00Z", fetchedAt: "2026-10-25T11:00:00Z" }, NOW)).toEqual({ state: "unavailable", reason: "stale" });
  });

  it("accepts a recent, source-labelled schedule with all required times", () => {
    expect(validateJamaatData(valid, NOW).state).toBe("ready");
  });

  it("uses the Europe/London clock for BST/GMT date handling", () => {
    expect(getLondonClockParts(new Date("2026-10-25T01:30:00Z"))).toEqual({ date: "2026-10-25", minutes: 90 });
  });

  it("does not calculate countdowns for another service date", () => {
    const status = validateJamaatData({ ...valid, serviceDate: "2026-10-24" }, NOW);
    expect(getNextJamaat(status, new Date(NOW))).toBeNull();
  });

  it("includes Jumu'ah in Friday countdowns when it is the next congregation", () => {
    const fridayNow = new Date("2026-10-30T12:45:00Z");
    const friday = validateJamaatData({
      ...valid,
      serviceDate: "2026-10-30",
      fajr: "05:30", zuhr: "12:30", asr: "15:00", maghrib: "17:45", isha: "19:00", jumuah: "13:00",
      fetchedAt: "2026-10-30T12:30:00Z", verifiedAt: "2026-10-30T09:00:00Z",
    }, fridayNow.getTime());
    expect(getNextJamaat(friday, fridayNow)).toEqual({ prayer: "jumuah", time: "13:00", minutesUntil: 15 });
  });

  it("never shows Jumu'ah as the next congregation on a non-Friday", () => {
    const sundayNow = new Date("2026-10-25T12:45:00Z");
    const sunday = validateJamaatData({ ...valid, fetchedAt: "2026-10-25T12:30:00Z" }, sundayNow.getTime());
    expect(getNextJamaat(sunday, sundayNow)?.prayer).not.toBe("jumuah");
  });

  it("gives cautious general weather wording, not invented site conditions", () => {
    expect(evaluateWeather(1, 85)?.message).toContain("local courtyard conditions have not been verified");
    expect(evaluateWeather(1, 20)?.message).toContain("local ice has not been verified");
    expect(evaluateWeather(11, 20)?.message).toBeNull();
    expect(evaluateWeather("11", 20)).toBeNull();
  });
});
