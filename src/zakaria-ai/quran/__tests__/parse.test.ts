import { describe, it, expect } from "vitest";
import { parseQuranRef, isValidRef } from "../parse";

describe("parseQuranRef", () => {
  it("parses a simple surah:ayah reference like 2:255", () => {
    const ref = parseQuranRef("What does 2:255 say about Allah?");
    expect(ref).toEqual({ surah: 2, ayah: 255 });
  });

  it("parses references with a dot separator", () => {
    const ref = parseQuranRef("Please explain 2.255");
    expect(ref).toEqual({ surah: 2, ayah: 255 });
  });

  it("parses 'Surah X verse Y' format", () => {
    const ref = parseQuranRef("What does Surah 2 verse 255 mean?");
    expect(ref).toEqual({ surah: 2, ayah: 255 });
  });

  it("parses 'Surah X ayah Y' format", () => {
    const ref = parseQuranRef("Surah 1 ayah 1");
    expect(ref).toEqual({ surah: 1, ayah: 1 });
  });

  it("parses 'quran X:Y' format", () => {
    const ref = parseQuranRef("Show me quran 3:26");
    expect(ref).toEqual({ surah: 3, ayah: 26 });
  });

  it("returns null for a vague question with no reference", () => {
    expect(parseQuranRef("Tell me about patience in the Quran")).toBeNull();
  });

  it("returns null for a greeting", () => {
    expect(parseQuranRef("Assalamu alaikum")).toBeNull();
  });

  it("returns null for a general Islamic question", () => {
    expect(parseQuranRef("How many times a day do Muslims pray?")).toBeNull();
  });

  it("returns null for a question mentioning a surah name without numbers", () => {
    expect(parseQuranRef("What does Surah Al-Baqarah say about charity?")).toBeNull();
  });

  it("rejects surah number 0", () => {
    expect(parseQuranRef("0:1")).toBeNull();
  });

  it("rejects surah number 115 (out of range)", () => {
    expect(parseQuranRef("115:1")).toBeNull();
  });

  it("rejects ayah 0", () => {
    expect(parseQuranRef("2:0")).toBeNull();
  });

  it("rejects ayah exceeding surah's verse count (2:287)", () => {
    expect(parseQuranRef("2:287")).toBeNull();
  });

  it("accepts ayah at the exact verse count boundary (2:286)", () => {
    expect(parseQuranRef("2:286")).toEqual({ surah: 2, ayah: 286 });
  });

  it("accepts the last surah (114:6)", () => {
    expect(parseQuranRef("114:6")).toEqual({ surah: 114, ayah: 6 });
  });

  it("rejects ayah exceeding Al-Fatiha's 7 verses (1:8)", () => {
    expect(parseQuranRef("1:8")).toBeNull();
  });

  it("returns the first valid reference when multiple patterns are present", () => {
    const ref = parseQuranRef("Compare 2:255 and 3:26");
    expect(ref).toEqual({ surah: 2, ayah: 255 });
  });

  it("does not mistake a lesson clock time for a valid Qur'an reference", () => {
    expect(parseQuranRef("My lesson starts at 15:30.")).toBeNull();
  });

  it("does not mistake AM/PM times for valid Qur'an references", () => {
    expect(parseQuranRef("The meeting is at 3:15 PM.")).toBeNull();
    expect(parseQuranRef("The appointment is at 3:15 p.m.")).toBeNull();
  });

  it("rejects a clock time after a temporal subject even without an AM/PM suffix", () => {
    expect(parseQuranRef("Prayer time: 15.30")).toBeNull();
    expect(parseQuranRef("Meeting 3:15")).toBeNull();
    expect(parseQuranRef("It is 3:15 now.")).toBeNull();
  });

  it("continues past a time-like match and finds a later explicit verse reference", () => {
    expect(parseQuranRef("At 3:15 PM, can you explain 2:255?")).toEqual({ surah: 2, ayah: 255 });
  });

});

describe("isValidRef", () => {
  it("accepts surah 1, ayah 1", () => {
    expect(isValidRef(1, 1)).toBe(true);
  });

  it("accepts surah 114, ayah 6", () => {
    expect(isValidRef(114, 6)).toBe(true);
  });

  it("rejects non-integer values", () => {
    expect(isValidRef(2.5, 1)).toBe(false);
    expect(isValidRef(2, 1.5)).toBe(false);
  });

  it("rejects surah 0", () => {
    expect(isValidRef(0, 1)).toBe(false);
  });

  it("rejects surah 115", () => {
    expect(isValidRef(115, 1)).toBe(false);
  });

  it("rejects ayah 0", () => {
    expect(isValidRef(1, 0)).toBe(false);
  });

  it("rejects ayah beyond surah verse count", () => {
    expect(isValidRef(1, 8)).toBe(false);
    expect(isValidRef(114, 7)).toBe(false);
  });
});
