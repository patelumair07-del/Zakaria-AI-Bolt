import { describe, expect, it } from "vitest";
import type { ChatMessage } from "../chat/types";
import {
  addStudyBookmark, exportStudyNotebook, makeStudyBookmark, sourcedStudyBookmarks,
  parseStudyBookmarks, searchStudyBookmarks, serializeStudyBookmarks,
  updateStudyCheck,
} from "./notebook";

function reply(id: string, content = "Islamic study answer"): ChatMessage {
  return { id, role: "assistant", status: "demo", timestamp: 1730000000000, content };
}

describe("opt-in browser-only study notebook", () => {
  it("accepts completed replies but never error/loading/user messages", () => {
    expect(makeStudyBookmark(reply("1"), 1730000000000)?.checkedByUser).toBe(false);
    expect(makeStudyBookmark({ ...reply("1"), role: "user" }, 1730000000000)).toBeNull();
    expect(makeStudyBookmark({ ...reply("1"), status: "loading" }, 1730000000000)).toBeNull();
    expect(makeStudyBookmark({ ...reply("1"), status: "error" }, 1730000000000)).toBeNull();
  });
  it("caps stored answer text and does not copy unchecked source URLs", () => {
    const saved = makeStudyBookmark({ ...reply("2", "X".repeat(9000)), source: { reference: "Surah Al-Fatihah 1:1", sourceUrl: "https://api.alquran.cloud/v1/ayah/1:1/en.sahih" } }, 1730000000000);
    expect(saved?.answer).toHaveLength(2500);
    expect(saved?.sourceReference).toBe("Surah Al-Fatihah 1:1");
    expect(saved).not.toHaveProperty("sourceUrl");
  });
  it("roundtrips valid state, rejecting corrupted or duplicate saved items", () => {
    const first = makeStudyBookmark(reply("id1"), 1730000000000)!;
    expect(parseStudyBookmarks(serializeStudyBookmarks([first]))).toEqual([first]);
    expect(parseStudyBookmarks("nope")).toEqual([]);
    expect(parseStudyBookmarks(JSON.stringify({ version: 1, items: [first, first] }))).toEqual([]);
  });
  it("rejects out-of-range dates before they reach the export formatter", () => {
    const saved = makeStudyBookmark(reply("id1"), 1730000000000)!;
    expect(parseStudyBookmarks(JSON.stringify({ version: 1, items: [{ ...saved, addedAt: 1e30 }] }))).toEqual([]);
  });
  it("blocks duplicates and enforces the 30-note cap", () => {
    const first = makeStudyBookmark(reply("id1"), 1730000000000)!;
    expect(addStudyBookmark([first], first)).toBeNull();
    const full = Array.from({ length: 30 }, (_, i) => makeStudyBookmark(reply(`id${i}`), 1730000000000 + i)!);
    expect(addStudyBookmark(full, makeStudyBookmark(reply("extra"), 1730000000000)!)).toBeNull();
  });
  it("only marks explicit user checks, never scholarly certification", () => {
    const first = makeStudyBookmark(reply("id1"), 1730000000000)!;
    expect(first.checkedByUser).toBe(false);
    expect(updateStudyCheck([first], "id1", true)[0].checkedByUser).toBe(true);
    expect(first.checkedByUser).toBe(false);
  });
  it("searches user-stored excerpts case-insensitively", () => {
    const first = makeStudyBookmark(reply("id1", "Dhikr after salah"), 1730000000000)!;
    expect(searchStudyBookmarks([first], "DHIKR")).toEqual([first]);
    expect(searchStudyBookmarks([first], "missing")).toEqual([]);
  });

  it("saves only fully validated Qur'an retrieval links with a matching reference", () => {
    const validSource = { reference: "Surah Al-Fatihah 1:1", sourceUrl: "https://api.alquran.cloud/v1/ayah/1:1/en.sahih", sourceKind: "quran-translation" as const,
      language: "English" as const, translation: "Sahih International", retrievalProvider: "alquran.cloud" as const, verificationScope: "retrieval-only" as const };
    const saved = makeStudyBookmark({ ...reply("ref1"), source: validSource }, 1730000000000)!;
    expect(saved.source?.sourceUrl).toBe(validSource.sourceUrl);
    expect(sourcedStudyBookmarks([saved])).toHaveLength(1);
    expect(exportStudyNotebook([saved])).toContain(validSource.sourceUrl);
    expect(parseStudyBookmarks(serializeStudyBookmarks([saved]))).toEqual([saved]);
  });
  it("never makes forged or mismatching URLs clickable", () => {
    const template = { reference: "Surah Al-Fatihah 1:1", sourceUrl: "https://api.alquran.cloud/v1/ayah/1:1/en.sahih", sourceKind: "quran-translation" as const,
      language: "English" as const, translation: "Sahih International", retrievalProvider: "alquran.cloud" as const, verificationScope: "retrieval-only" as const };
    for (const badUrl of ["https://evil.example/v1/ayah/1:1/en.sahih", "https://api.alquran.cloud.evil.example/v1/ayah/1:1/en.sahih", "https://api.alquran.cloud/v1/ayah/2:1/en.sahih", "javascript:alert(1)"]) {
      const saved = makeStudyBookmark({ ...reply("bad"), source: { ...template, sourceUrl: badUrl } }, 1730000000000)!;
      expect(saved.source).toBeUndefined();
      expect(sourcedStudyBookmarks([saved])).toHaveLength(0);
    }
  });
  it("rejects crafted persisted records containing invalid source objects", () => {
    const saved = makeStudyBookmark(reply("ref"), 1730000000000)!;
    expect(parseStudyBookmarks(JSON.stringify({version:1,items:[{...saved,source:{reference:'Quran 1:1',sourceUrl:'javascript:alert(1)'}}]}))).toEqual([]);
  });
  it("export text unambiguously warns notes are unverified", () => {
    const first = makeStudyBookmark(reply("id1"), 1730000000000)!;
    expect(exportStudyNotebook([first])).toContain("NOT automatically verified");
    expect(exportStudyNotebook([first])).toContain("Not checked");
  });
});
