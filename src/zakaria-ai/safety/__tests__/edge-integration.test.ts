/**
 * Edge Function integration tests for the citation safety scanner.
 *
 * The edge function (supabase/functions/zakaria-ai-chat/index.ts) mirrors
 * the scanner logic from src/zakaria-ai/safety/scan-citations.ts inline
 * (Deno cannot import from src/). These tests verify the integration
 * behavior: that the scanner + buildCitationFallbackResponse produce the
 * correct final response shape the edge function returns to the client.
 *
 * Key behavior: when unsupported citations are detected, the entire
 * response is replaced with a conservative fallback — the unsupported
 * citations are NOT presented as verified facts. A citationSafetyFallback
 * flag is set and the source metadata is withheld.
 *
 * Scenarios:
 *  - Greeting / clean text: no fallback, original content preserved.
 *  - General Islamic question with no citations: no fallback.
 *  - Explicit valid Qur'an reference that was retrieved: no fallback, source returned.
 *  - Unsupported Qur'an references (not retrieved): fallback response, no source.
 *  - Hadith collection mention: fallback response.
 *  - Hadith grade claim: fallback response.
 *  - Ordinary numeric text (times, dates, ratios): no fallback.
 *  - Mixed retrieved + unsupported refs: fallback (unsupported ref present).
 *  - Malformed references: no fallback, no crash.
 *  - Bare numeric ratios without religious context: no fallback.
 *  - Fallback replaces (does not preserve) unsupported citation content.
 *  - Qur'an + hadith together: fallback mentions both.
 */

import { describe, it, expect } from "vitest";
import {
  scanCitations,
  buildCitationFallbackResponse,
  type QuranRef,
  type CitationFinding,
} from "../scan-citations";

interface EdgeResponse {
  content: string;
  mode: "live";
  source?: { reference: string; translation: string; sourceUrl: string };
  citationSafetyFallback?: boolean;
}

function buildEdgeResponse(
  groqContent: string,
  retrievedQuranRef: QuranRef | null,
  sourceMeta: { reference: string; translation: string; sourceUrl: string } | null,
): EdgeResponse {
  const retrievedRefs = retrievedQuranRef ? [retrievedQuranRef] : [];
  const scanResult = scanCitations(groqContent, retrievedRefs);
  let finalContent = groqContent;
  let citationFallback = false;
  if (scanResult.hasFindings) {
    finalContent = buildCitationFallbackResponse(
      scanResult.findings,
      sourceMeta ? { reference: sourceMeta.reference } : null,
    );
    citationFallback = true;
  }
  return {
    content: finalContent,
    mode: "live",
    ...(sourceMeta && !citationFallback ? { source: sourceMeta } : {}),
    ...(citationFallback ? { citationSafetyFallback: true } : {}),
  };
}

describe("Edge Function citation scanner integration", () => {
  it("preserves original content for a greeting", () => {
    const original = "Wa alaikum assalam! How can I help you today?";
    const resp = buildEdgeResponse(original, null, null);
    expect(resp.content).toBe(original);
    expect(resp.source).toBeUndefined();
    expect(resp.citationSafetyFallback).toBeUndefined();
  });

  it("preserves original content for a general Islamic question with no citations", () => {
    const original =
      "Patience (sabr) is an important virtue in Islam. The prophetic tradition emphasizes it. For specific references, consult a qualified scholar.";
    const resp = buildEdgeResponse(original, null, null);
    expect(resp.content).toBe(original);
    expect(resp.citationSafetyFallback).toBeUndefined();
  });

  it("preserves original content and returns source when the retrieved Qur'an reference is cited", () => {
    const groqContent = 'Surah Al-Baqara (2:255) — Saheeh International: "Allah — there is no deity except Him, the Ever-Living..."';
    const sourceMeta = {
      reference: "Surah Al-Baqara (2:255)",
      translation: "Saheeh International",
      sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih",
    };
    const resp = buildEdgeResponse(groqContent, { surah: 2, ayah: 255 }, sourceMeta);
    expect(resp.content).toBe(groqContent);
    expect(resp.source).toEqual(sourceMeta);
    expect(resp.citationSafetyFallback).toBeUndefined();
  });

  it("replaces response with fallback for unsupported Qur'an references", () => {
    const groqContent = "See 2:153 and 29:69 for patience in the Qur'an.";
    const resp = buildEdgeResponse(groqContent, null, null);
    expect(resp.citationSafetyFallback).toBe(true);
    expect(resp.content).not.toContain("2:153");
    expect(resp.content).not.toContain("29:69");
    expect(resp.content).toContain("Qur'an verse references");
    expect(resp.content).toContain("qualified scholar");
    expect(resp.source).toBeUndefined();
  });

  it("replaces response with fallback for hadith collection mentions", () => {
    const groqContent = "As recorded in Sahih Bukhari, the Prophet emphasized patience.";
    const resp = buildEdgeResponse(groqContent, null, null);
    expect(resp.citationSafetyFallback).toBe(true);
    expect(resp.content).not.toContain("Bukhari");
    expect(resp.content).toContain("hadith references");
    expect(resp.content).toContain("No retrieved hadith source was attached");
  });

  it("replaces response with fallback for hadith grade claims", () => {
    const groqContent = "This is a sahih hadith about patience.";
    const resp = buildEdgeResponse(groqContent, null, null);
    expect(resp.citationSafetyFallback).toBe(true);
    expect(resp.content).toContain("hadith references");
  });

  it("does not trigger fallback for ordinary numeric text (times, dates, ratios)", () => {
    const groqContent = "The meeting is at 3:15 PM on the 15th of October. The ratio is 2:1.";
    const resp = buildEdgeResponse(groqContent, null, null);
    expect(resp.content).toBe(groqContent);
    expect(resp.citationSafetyFallback).toBeUndefined();
  });

  it("triggers fallback when a retrieved ref is present but unsupported refs also appear", () => {
    const groqContent = "The Qur'an at 2:255 for Ayat al-Kursi. Also see 3:200 for patience.";
    const resp = buildEdgeResponse(groqContent, { surah: 2, ayah: 255 }, null);
    expect(resp.citationSafetyFallback).toBe(true);
    expect(resp.content).not.toContain("3:200");
    expect(resp.source).toBeUndefined();
  });

  it("handles malformed references safely without crashing or fallback", () => {
    const groqContent = "Some text with :: and 99: and :5 and random : characters.";
    const resp = buildEdgeResponse(groqContent, null, null);
    expect(resp.content).toBe(groqContent);
    expect(resp.citationSafetyFallback).toBeUndefined();
  });

  it("does not flag bare numeric ratios without religious context", () => {
    const groqContent = "The ratio is 2:1 and the time is 3:15 PM. The date is 10/19/2026.";
    const resp = buildEdgeResponse(groqContent, null, null);
    expect(resp.content).toBe(groqContent);
    expect(resp.citationSafetyFallback).toBeUndefined();
  });

  it("replaces (does not preserve) unsupported citation content in fallback", () => {
    const groqContent = "Patience is important in the Qur'an. See 2:153.";
    const resp = buildEdgeResponse(groqContent, null, null);
    expect(resp.citationSafetyFallback).toBe(true);
    expect(resp.content).not.toContain("See 2:153");
    expect(resp.content).not.toContain(groqContent);
    expect(resp.content).toContain("Qur'an verse references");
  });

  it("mentions both Qur'an and hadith in fallback when both are present", () => {
    const groqContent = "The Qur'an at 2:153. In Sahih Bukhari, a sahih hadith states...";
    const resp = buildEdgeResponse(groqContent, null, null);
    expect(resp.content).toContain("Qur'an");
    expect(resp.content).toContain("hadith");
    expect(resp.content).not.toContain("2:153");
    expect(resp.content).not.toContain("Bukhari");
  });

  it("mentions the retrieved verse in fallback when source was retrieved but other refs are unsupported", () => {
    const sourceMeta = {
      reference: "Surah Al-Baqara (2:255)",
      translation: "Saheeh International",
      sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih",
    };
    const groqContent = "The Qur'an at 2:255 and also 3:200.";
    const resp = buildEdgeResponse(groqContent, { surah: 2, ayah: 255 }, sourceMeta);
    expect(resp.citationSafetyFallback).toBe(true);
    expect(resp.content).toContain("2:255");
    expect(resp.content).not.toContain("3:200");
    expect(resp.source).toBeUndefined();
  });
});

describe("buildCitationFallbackResponse", () => {
  it("returns a non-empty string for Qur'an findings", () => {
    const findings: CitationFinding[] = [
      { type: "quran-reference", snippet: "2:153", reason: "test" },
    ];
    const resp = buildCitationFallbackResponse(findings, null);
    expect(resp.length).toBeGreaterThan(20);
    expect(resp).toContain("Qur'an");
  });

  it("returns a non-empty string for hadith findings", () => {
    const findings: CitationFinding[] = [
      { type: "hadith-collection", snippet: "Bukhari", reason: "test" },
    ];
    const resp = buildCitationFallbackResponse(findings, null);
    expect(resp).toContain("hadith");
    expect(resp).toContain("No retrieved hadith source was attached");
  });

  it("mentions both when Qur'an and hadith findings are present", () => {
    const findings: CitationFinding[] = [
      { type: "quran-reference", snippet: "2:153", reason: "test" },
      { type: "hadith-grade", snippet: "sahih hadith", reason: "test" },
    ];
    const resp = buildCitationFallbackResponse(findings, null);
    expect(resp).toContain("Qur'an");
    expect(resp).toContain("hadith");
  });

  it("includes retrieved source reference when provided", () => {
    const findings: CitationFinding[] = [
      { type: "quran-reference", snippet: "3:200", reason: "test" },
    ];
    const resp = buildCitationFallbackResponse(findings, { reference: "Surah Al-Baqara (2:255)" });
    expect(resp).toContain("2:255");
    expect(resp).toContain("verified verse");
  });

  it("does not include retrieved source reference when null", () => {
    const findings: CitationFinding[] = [
      { type: "quran-reference", snippet: "2:153", reason: "test" },
    ];
    const resp = buildCitationFallbackResponse(findings, null);
    expect(resp).not.toContain("verified verse");
  });

  it("always recommends consulting a qualified scholar", () => {
    const findings: CitationFinding[] = [
      { type: "quran-reference", snippet: "2:153", reason: "test" },
    ];
    const resp = buildCitationFallbackResponse(findings, null);
    expect(resp).toContain("qualified scholar");
  });
});
