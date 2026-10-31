import { describe, expect, it } from "vitest";
import { parseEdgeFunctionResponse } from "../response-validation";

const validSource = {
  reference: "Surah Al-Baqara (2:255)",
  translation: "Saheeh International",
  sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih",
  sourceKind: "quran-translation",
  language: "English",
  retrievalProvider: "alquran.cloud",
  verificationScope: "retrieval-only",
};

describe("parseEdgeFunctionResponse", () => {
  it("accepts a well-formed live response and its Quran source", () => {
    const parsed = parseEdgeFunctionResponse({ content: "A retrieved translation.", mode: "live", source: validSource });
    expect(parsed?.mode).toBe("live");
    expect(parsed?.source?.sourceUrl).toBe(validSource.sourceUrl);
    expect(parsed?.source?.verificationScope).toBe("retrieval-only");
  });

  it("accepts allowlisted hadith source metadata without inventing a translation label", () => {
    const source = {
      reference: "Sahih al-Bukhari 1",
      sourceUrl: "https://sunnah.com/bukhari:1",
      sourceKind: "hadith",
      retrievalProvider: "sunnah.com",
      verificationScope: "retrieval-only",
      hadithGrade: "Source grade — source grader",
    };
    const parsed = parseEdgeFunctionResponse({ content: "Retrieved hadith record", mode: "live", source });
    expect(parsed?.source?.sourceKind).toBe("hadith");
    expect(parsed?.source?.translation).toBeUndefined();
    expect(parsed?.source?.hadithGrade).toBe(source.hadithGrade);
  });

  it("rejects lookalike Sunnah.com hosts and hadith paths outside the allowlist", () => {
    const source = { reference: "Bukhari 1", sourceUrl: "https://sunnah.com/bukhari:1", sourceKind: "hadith", retrievalProvider: "sunnah.com", verificationScope: "retrieval-only" };
    for (const sourceUrl of ["https://sunnah.com.evil.example/bukhari:1", "https://sunnah.com/unknown:1", "http://sunnah.com/bukhari:1"]) {
      const parsed = parseEdgeFunctionResponse({ content: "Answer", mode: "live", source: { ...source, sourceUrl } });
      expect(parsed?.source).toBeUndefined();
    }
  });

  it("rejects missing, empty, oversized, or unknown-mode responses", () => {
    expect(parseEdgeFunctionResponse(null)).toBeNull();
    expect(parseEdgeFunctionResponse({ content: " ", mode: "live" })).toBeNull();
    expect(parseEdgeFunctionResponse({ content: "x".repeat(20_001), mode: "live" })).toBeNull();
    expect(parseEdgeFunctionResponse({ content: "hello", mode: "maybe" })).toBeNull();
  });

  it.each([
    "javascript:alert(1)",
    "https://attacker.example/fake",
    "http://api.alquran.cloud/v1/ayah/2:255/en.sahih",
    "https://api.alquran.cloud.evil.example/v1/ayah/2:255/en.sahih",
    "https://api.alquran.cloud/v1/surah/2",
    "https://user:pass@api.alquran.cloud/v1/ayah/2:255/en.sahih",
  ])("drops an untrusted source URL: %s", (sourceUrl) => {
    const parsed = parseEdgeFunctionResponse({ content: "Answer", mode: "live", source: { ...validSource, sourceUrl } });
    expect(parsed?.content).toBe("Answer");
    expect(parsed?.source).toBeUndefined();
  });

  it.each([
    { sourceKind: undefined },
    { language: undefined },
    { retrievalProvider: undefined },
    { verificationScope: undefined },
    { sourceKind: "hadith" },
    { verificationScope: "scholarly-verified" },
  ])("rejects Quran citations without the complete retrieval-only provenance contract: %o", (overrides) => {
    const parsed = parseEdgeFunctionResponse({ content: "Answer remains available", mode: "live", source: { ...validSource, ...overrides } });
    expect(parsed?.content).toBe("Answer remains available");
    expect(parsed?.source).toBeUndefined();
  });

  it("keeps a valid answer when optional source metadata is malformed", () => {
    const parsed = parseEdgeFunctionResponse({ content: "Answer", mode: "live", source: { ...validSource, reference: "" } });
    expect(parsed?.content).toBe("Answer");
    expect(parsed?.source).toBeUndefined();
  });

  it("accepts a valid not-configured response for explicit demo fallback", () => {
    expect(parseEdgeFunctionResponse({ content: "Configure the provider first.", mode: "not-configured" })?.mode).toBe("not-configured");
  });

  it("accepts a server-side out-of-scope refusal without treating it as a live AI answer", () => {
    expect(parseEdgeFunctionResponse({ content: "This assistant is limited to Islamic topics.", mode: "scope-blocked" })?.mode).toBe("scope-blocked");
  });

  it("accepts a fixed safeguarding-review response from the edge function", () => {
    const parsed = parseEdgeFunctionResponse({ content: "Here are safe next steps.", mode: "safeguarding-review" });
    expect(parsed?.mode).toBe("safeguarding-review");
    expect(parsed?.content).toBe("Here are safe next steps.");
  });

  it("accepts fixed scholar escalation responses from the edge function", () => {
    expect(parseEdgeFunctionResponse({ content: "Please speak with a qualified scholar.", mode: "scholar-escalation" })?.mode).toBe("scholar-escalation");
  });
});
