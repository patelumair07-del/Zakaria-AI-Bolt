/**
 * Qur'an verse lookup via the alquran.cloud API (Islamic Network).
 *
 * Fetches the Saheeh International English translation for a given surah:ayah
 * reference. The selected endpoint returns English only; Arabic is not fetched
 * here. All network access is server-side only.
 *
 * API: https://api.alquran.cloud/v1/ayah/{surah}:{ayah}/en.sahih
 * No API key required. No payment details. Free to use.
 *
 * The caller injects the retrieved verse into the Groq prompt as untrusted
 * source context. A retrieved verse confirms that the text was returned by
 * the selected source — it does not independently establish the accuracy of interpretation, tafsir, or that
 * the verse supports every claim the user makes.
 */

import { getSurahMeta } from "./surahs";
import { isValidRef } from "./parse";
import type { QuranLookupResult, QuranVerse } from "./types";

const API_BASE = "https://api.alquran.cloud/v1";
const EDITION = "en.sahih";
const LOOKUP_TIMEOUT_MS = 5_000;

interface AlQuranAyahResponse {
  code: number;
  status: string;
  data:
    | {
        number: number;
        text: string;
        edition: { identifier: string; name: string; englishName: string };
        surah: {
          number: number;
          name: string;
          englishName: string;
          englishNameTranslation: string;
        };
        numberInSurah: number;
      }
    | {
        number: number;
        text: string;
        edition: { identifier: string; name: string; englishName: string };
        ayahs: Array<{
          number: number;
          text: string;
          numberInSurah: number;
          surah: {
            number: number;
            name: string;
            englishName: string;
            englishNameTranslation: string;
          };
          edition: { identifier: string; name: string; englishName: string };
        }>;
      };
}

interface SingleAyahData {
  number: number;
  text: string;
  edition: { identifier: string; name: string; englishName: string };
  surah: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
  };
  numberInSurah: number;
}

function isSingleAyah(
  data: AlQuranAyahResponse["data"],
): data is SingleAyahData {
  return (
    typeof data === "object" &&
    data !== null &&
    "surah" in data &&
    "numberInSurah" in data &&
    !("ayahs" in data)
  );
}

export function buildAyahUrl(surah: number, ayah: number): string {
  return `${API_BASE}/ayah/${surah}:${ayah}/${EDITION}`;
}

export async function lookupQuranVerse(
  surah: number,
  ayah: number,
  fetchFn: typeof fetch = fetch,
): Promise<QuranLookupResult> {
  if (!isValidRef(surah, ayah)) {
    return {
      ok: false,
      reason: "invalid-ref",
      message: "The verse reference is invalid or out of range.",
    };
  }

  const url = buildAyahUrl(surah, ayah);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const response = await fetchFn(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      // The source URL is fixed; reject redirects rather than following a
      // response to an unexpected host or endpoint.
      redirect: "error",
    });

    if (!response.ok) {
      if (response.status === 404) {
        return { ok: false, reason: "not-found", message: "The requested verse was not found." };
      }
      return { ok: false, reason: "error", message: "The Qur'an source returned an error." };
    }

    // Keep the timeout active while reading the body, not just until headers arrive.
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return { ok: false, reason: "error", message: "The Qur'an source returned an unexpected content type." };
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return { ok: false, reason: "timeout", message: "The Qur'an source lookup timed out." };
      }
      return { ok: false, reason: "error", message: "Received an invalid response from the Qur'an source." };
    }

    return parseAyahResponse(json, surah, ayah);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { ok: false, reason: "timeout", message: "The Qur'an source lookup timed out." };
    }
    return { ok: false, reason: "error", message: "Could not reach the Qur'an source." };
  } finally {
    clearTimeout(timeout);
  }
}

export function parseAyahResponse(
  json: unknown,
  requestedSurah: number,
  requestedAyah: number,
): QuranLookupResult {
  if (typeof json !== "object" || json === null) {
    return { ok: false, reason: "error", message: "Invalid response structure." };
  }

  const body = json as Partial<AlQuranAyahResponse>;

  if (
    !isValidRef(requestedSurah, requestedAyah) ||
    body.code !== 200 ||
    body.status !== "OK" ||
    body.data === undefined ||
    body.data === null
  ) {
    return { ok: false, reason: "error", message: "The Qur'an source returned a non-OK status." };
  }

  const data = body.data;

  if (!isSingleAyah(data)) {
    return { ok: false, reason: "error", message: "The API returned an unexpected data shape." };
  }

  const surahObj = data.surah;
  if (
    typeof surahObj !== "object" ||
    surahObj === null ||
    surahObj.number !== requestedSurah ||
    data.numberInSurah !== requestedAyah
  ) {
    return {
      ok: false,
      reason: "error",
      message: "The returned verse does not match the requested reference.",
    };
  }

  const meta = getSurahMeta(requestedSurah);
  if (!meta) {
    return { ok: false, reason: "error", message: "Unknown surah." };
  }

  // Do not silently accept a different translation edition or malformed text.
  if (
    typeof data.text !== "string" ||
    data.text.trim().length === 0 ||
    data.text.length > 4_000 ||
    typeof data.edition?.identifier !== "string" ||
    data.edition.identifier !== "en.sahih" ||
    typeof data.edition.englishName !== "string" ||
    data.edition.englishName.trim().length === 0 ||
    typeof surahObj.name !== "string" ||
    typeof surahObj.englishName !== "string"
  ) {
    return { ok: false, reason: "error", message: "The Qur'an source returned incomplete or unexpected verse metadata." };
  }

  const verse: QuranVerse = {
    surah: requestedSurah,
    ayah: requestedAyah,
    surahName: surahObj.name,
    surahNameEnglish: surahObj.englishName,
    arabicText: "", // alquran.cloud en.sahih returns English only; Arabic would need a separate fetch
    englishText: data.text,
    translationEdition: data.edition.identifier,
    translationName: data.edition.englishName,
    sourceUrl: buildAyahUrl(requestedSurah, requestedAyah),
  };

  return { ok: true, verse };
}

/**
 * Formats a retrieved verse as a clearly-delimited untrusted source context
 * block for injection into the Groq system prompt. The model is instructed
 * to quote from this block verbatim and not to invent additional verses.
 */
export function formatVerseAsSourceContext(verse: QuranVerse): string {
  const ref = `Surah ${verse.surahNameEnglish} (${verse.surah}:${verse.ayah})`;
  return [
    "=== RETRIEVED QUR'AN TRANSLATION SOURCE (retrieved from alquran.cloud) ===",
    `Reference: ${ref}`,
    `Surah name (Arabic): ${verse.surahName}`,
    `English translation: ${verse.englishText}`,
    `Translation edition: ${verse.translationName} (${verse.translationEdition})`,
    `Retrieval source URL (alquran.cloud API): ${verse.sourceUrl}`,
    "=== END RETRIEVED QUR'AN TRANSLATION SOURCE ===",
    "",
    "Instructions for this source:",
    "- You may quote from the English text above verbatim. Do not rewrite it while keeping quotation marks.",
    "- Clearly identify it as an English translation, not the Arabic original.",
    "- Include the surah name, verse number, and translation name when citing this source.",
    "- Do not invent or quote additional verses beyond what appears above.",
    "- A successful lookup confirms that alquran.cloud returned translation text for the requested reference and edition. It does not independently establish the accuracy of interpretation or tafsir, or that the verse supports every claim the user makes.",
  ].join("\n");
}
