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

  it("does not treat a clock time with AM/PM as a Qur'an reference", () => {
    expect(parseQuranRef("The class is at 3:15 PM after the Qur'an lesson.")).toBeNull();
  });

  it("does not treat a clock time introduced by 'at' as a Qur'an reference", () => {
    expect(parseQuranRef("Please remind me at 3:15")).toBeNull();
  });

  it("still parses a verse reference near time-related wording when explicitly labelled", () => {
    expect(parseQuranRef("Explain verse 3:15, then my class starts at 4 PM")).toEqual({ surah: 3, ayah: 15 });
  });

  it("does not treat a clock time with AM/PM as a Qur'an reference", () => {
    expect(parseQuranRef("The class is at 3:15 PM after the Qur'an lesson.")).toBeNull();
  });

  it("does not treat a clock time introduced by 'at' as a Qur'an reference", () => {
    expect(parseQuranRef("Please remind me at 3:15")).toBeNull();
  });

  it("still parses a verse reference near time-related wording when explicitly labelled", () => {
    expect(parseQuranRef("Explain verse 3:15, then my class starts at 4 PM")).toEqual({ surah: 3, ayah: 15 });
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
