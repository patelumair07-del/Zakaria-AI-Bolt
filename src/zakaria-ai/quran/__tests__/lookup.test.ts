import { describe, it, expect, vi, afterEach } from "vitest";
import { lookupQuranVerse, parseAyahResponse, formatVerseAsSourceContext, buildAyahUrl } from "../lookup";
import type { QuranVerse } from "../types";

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

describe("buildAyahUrl", () => {
  it("builds the correct alquran.cloud URL", () => {
    expect(buildAyahUrl(2, 255)).toBe(
      "https://api.alquran.cloud/v1/ayah/2:255/en.sahih",
    );
  });
});

describe("lookupQuranVerse — success", () => {
  it("returns a verse on a valid API response for 2:255", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockOkResponse(validApiResponseBody(2, 255))));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.verse.surah).toBe(2);
      expect(result.verse.ayah).toBe(255);
      expect(result.verse.englishText).toContain("Allah");
      expect(result.verse.translationEdition).toBe("en.sahih");
      expect(result.verse.translationName).toBe("Saheeh International");
      expect(result.verse.sourceUrl).toBe("https://api.alquran.cloud/v1/ayah/2:255/en.sahih");
    }
  });
});

describe("lookupQuranVerse — redirect safety", () => {
  it("rejects redirects rather than following them", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("redirect mode error"));
    const result = await lookupQuranVerse(2, 255, fetchMock);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: "error" });
    expect(result.ok).toBe(false);
  });
});

describe("lookupQuranVerse — invalid ref", () => {
  it("returns invalid-ref without making a network call", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await lookupQuranVerse(0, 1);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("invalid-ref");
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns invalid-ref for ayah exceeding surah verse count", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await lookupQuranVerse(1, 8);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("invalid-ref");
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("lookupQuranVerse — content type", () => {
  it("rejects a successful HTTP response that is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>not json</html>", {
      status: 200,
      headers: { "Content-Type": "text/html" },
    })));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("content type");
  });
});

describe("lookupQuranVerse — not found", () => {
  it("returns not-found on 404", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response("Not Found", { status: 404 }),
    ));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("not-found");
    }
  });
});

describe("lookupQuranVerse — timeout", () => {
  it("returns timeout on AbortError", async () => {
    const abortError = new DOMException("Aborted", "AbortError");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abortError));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("timeout");
    }
  });
});

describe("lookupQuranVerse — network error", () => {
  it("returns error on network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
    }
  });
});

describe("lookupQuranVerse — malformed JSON", () => {
  it("returns error on invalid JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response("not json", { status: 200, headers: { "Content-Type": "application/json" } }),
    ));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
    }
  });
});

describe("lookupQuranVerse — server error", () => {
  it("returns error on 500", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response("Internal Server Error", { status: 500 }),
    ));

    const result = await lookupQuranVerse(2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
    }
  });
});

describe("parseAyahResponse — source provenance validation", () => {
  it("rejects a response for a different translation edition", () => {
    const body = validApiResponseBody(2, 255);
    body.data.edition.identifier = "en.pickthall";
    const result = parseAyahResponse(body, 2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("metadata");
  });

  it("rejects empty translation text", () => {
    const body = validApiResponseBody(2, 255);
    body.data.text = "   ";
    const result = parseAyahResponse(body, 2, 255);
    expect(result.ok).toBe(false);
  });

  it("rejects implausibly large translation payloads", () => {
    const body = validApiResponseBody(2, 255);
    body.data.text = "x".repeat(4001);
    const result = parseAyahResponse(body, 2, 255);
    expect(result.ok).toBe(false);
  });
});

describe("parseAyahResponse — mismatched reference", () => {
  it("returns error when returned surah does not match requested surah", () => {
    const result = parseAyahResponse(validApiResponseBody(3, 255), 2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
      expect(result.message).toContain("does not match");
    }
  });

  it("returns error when returned ayah does not match requested ayah", () => {
    const result = parseAyahResponse(validApiResponseBody(2, 254), 2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
      expect(result.message).toContain("does not match");
    }
  });
});

describe("parseAyahResponse — wrong status", () => {
  it("returns error when API status is not OK", () => {
    const body = { code: 404, status: "NOT_FOUND", data: null };
    const result = parseAyahResponse(body, 2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
    }
  });
});

describe("parseAyahResponse — API status code", () => {
  it("rejects a response whose HTTP-like API code is not 200", () => {
    const body = validApiResponseBody(2, 255);
    body.code = 500;
    const result = parseAyahResponse(body, 2, 255);
    expect(result.ok).toBe(false);
  });
});

describe("parseAyahResponse — unexpected data shape", () => {
  it("returns error when data is an array (batch response)", () => {
    const body = {
      code: 200,
      status: "OK",
      data: [{ number: 1, text: "..." }],
    };
    const result = parseAyahResponse(body, 2, 255);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("error");
    }
  });
});

describe("formatVerseAsSourceContext", () => {
  const verse: QuranVerse = {
    surah: 2,
    ayah: 255,
    surahName: "البقرة",
    surahNameEnglish: "Al-Baqara",
    arabicText: "",
    englishText: "Allah! There is no deity except Him, the Ever-Living.",
    translationEdition: "en.sahih",
    translationName: "Saheeh International",
    sourceUrl: "https://api.alquran.cloud/v1/ayah/2:255/en.sahih",
  };

  it("includes the reference with surah name and number", () => {
    const text = formatVerseAsSourceContext(verse);
    expect(text).toContain("Al-Baqara");
    expect(text).toContain("2:255");
  });

  it("includes the English translation text", () => {
    const text = formatVerseAsSourceContext(verse);
    expect(text).toContain("Allah! There is no deity except Him");
  });

  it("identifies the translation by name and edition", () => {
    const text = formatVerseAsSourceContext(verse);
    expect(text).toContain("Saheeh International");
    expect(text).toContain("en.sahih");
  });

  it("instructs the model not to invent additional verses", () => {
    const text = formatVerseAsSourceContext(verse);
    expect(text).toContain("Do not invent");
    expect(text).toContain("additional verses");
  });

  it("instructs the model to identify it as an English translation, not Arabic original", () => {
    const text = formatVerseAsSourceContext(verse);
    expect(text).toContain("English translation");
    expect(text).toContain("not the Arabic original");
  });

  it("includes the source URL for attribution", () => {
    const text = formatVerseAsSourceContext(verse);
    expect(text).toContain("https://api.alquran.cloud/v1/ayah/2:255/en.sahih");
  });

  it("does not claim the translation verifies interpretation or tafsir", () => {
    const text = formatVerseAsSourceContext(verse);
    expect(text).toContain("does not independently establish the accuracy of interpretation");
    expect(text).toContain("tafsir");
  });
});
