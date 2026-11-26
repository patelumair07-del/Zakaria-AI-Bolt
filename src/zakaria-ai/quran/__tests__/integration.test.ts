import { describe, it, expect, vi, afterEach } from "vitest";
import { parseQuranRef } from "../parse";
import { lookupQuranVerse, formatVerseAsSourceContext } from "../lookup";

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockOkResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function validApiResponseBody(surah: number, ayah: number) {
  return {
    code: 200,
    status: "OK",
    data: {
      number: surah * 1000 + ayah,
      text: "Allah! There is no deity except Him, the Ever-Living, the Sustainer of existence.",
      edition: {
        identifier: "en.sahih",
        name: "Saheeh International",
        englishName: "Saheeh International",
      },
      surah: {
        number: surah,
        name: "البقرة",
        englishName: "Al-Baqara",
        englishNameTranslation: "The Cow",
      },
      numberInSurah: ayah,
    },
  };
}

describe("Qur'an source retrieval integration flow", () => {
  it("end-to-end: parses 2:255 from message, looks up verse, formats as source context", async () => {
    const message = "Can you explain 2:255?";
    const ref = parseQuranRef(message);
    expect(ref).toEqual({ surah: 2, ayah: 255 });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockOkResponse(validApiResponseBody(2, 255))));

    const lookup = await lookupQuranVerse(ref!.surah, ref!.ayah);
    expect(lookup.ok).toBe(true);
    if (lookup.ok) {
      const context = formatVerseAsSourceContext(lookup.verse);
      expect(context).toContain("RETRIEVED QUR'AN TRANSLATION");
      expect(context).toContain("2:255");
      expect(context).toContain("Al-Baqara");
      expect(context).toContain("Saheeh International");
      expect(context).toContain("Allah! There is no deity except Him");
    }
  });

  it("a successful lookup's source context preserves the exact returned text", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockOkResponse(validApiResponseBody(2, 255))));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const context = formatVerseAsSourceContext(result.verse);
      expect(context).toContain(
        "Allah! There is no deity except Him, the Ever-Living, the Sustainer of existence.",
      );
    }
  });

  it("a failed lookup does not produce source context", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    // No source context is generated — the caller will not inject any
    // "RETRIEVED QUR'AN TRANSLATION" block, so the model cannot claim verification.
  });

  it("an ambiguous message does not trigger a lookup", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const ref = parseQuranRef("Tell me about patience in the Quran");
    expect(ref).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a greeting does not trigger a lookup", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const ref = parseQuranRef("Assalamu alaikum");
    expect(ref).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a mosque-specific question does not trigger a lookup", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const ref = parseQuranRef("What are the prayer times at Zakaria Masjid?");
    expect(ref).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a lesson clock time that overlaps valid verse numbering does not trigger a lookup", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const ref = parseQuranRef("My lesson starts at 15:30.");
    if (ref) await lookupQuranVerse(ref.surah, ref.ayah);
    expect(ref).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("source context instructs the model not to claim verification of interpretation", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockOkResponse(validApiResponseBody(2, 255))));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const context = formatVerseAsSourceContext(result.verse);
      expect(context).toContain("does not verify interpretation");
      expect(context).toContain("tafsir");
    }
  });

  it("source context distinguishes English translation from Arabic original", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockOkResponse(validApiResponseBody(2, 255))));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const context = formatVerseAsSourceContext(result.verse);
      expect(context).toContain("English translation");
      expect(context).toContain("not the Arabic original");
    }
  });

  it("source context includes the source URL for attribution", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockOkResponse(validApiResponseBody(2, 255))));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const context = formatVerseAsSourceContext(result.verse);
      expect(context).toContain("https://quran.com/2:255");
    }
  });

  it("source context includes the translation edition identifier", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockOkResponse(validApiResponseBody(2, 255))));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const context = formatVerseAsSourceContext(result.verse);
      expect(context).toContain("en.sahih");
    }
  });
});

describe("Failed lookup — no source represented as verified", () => {
  it("timeout produces no source context", async () => {
    const abortError = new DOMException("Aborted", "AbortError");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abortError));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("timeout");
    }
  });

  it("404 produces no source context", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response("Not Found", { status: 404 }),
    ));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("not-found");
    }
  });

  it("malformed JSON produces no source context", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response("broken", { status: 200, headers: { "Content-Type": "application/json" } }),
    ));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
    }
  });

  it("mismatched surah in response produces no source context", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockOkResponse(validApiResponseBody(3, 255))));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
      expect(result.message).toContain("does not match");
    }
  });
});
