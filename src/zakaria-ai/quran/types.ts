/**
 * Types for Qur'an verse reference parsing and source retrieval.
 *
 * The edge function maintains its own copy of these types because Deno
 * cannot import from the Vite src/ directory. The two copies must be
 * kept consistent.
 */

/** A parsed Qur'an reference: surah number (1–114) and ayah number (≥1). */
export interface QuranRef {
  surah: number;
  ayah: number;
}

/** A verse successfully retrieved from the alquran.cloud API. */
export interface QuranVerse {
  surah: number;
  ayah: number;
  surahName: string;
  surahNameEnglish: string;
  arabicText: string;
  englishText: string;
  translationEdition: string;
  translationName: string;
  sourceUrl: string;
}

/** Result of a verse lookup — either a verse or a reason the lookup failed. */
export type QuranLookupResult =
  | { ok: true; verse: QuranVerse }
  | { ok: false; reason: "invalid-ref" | "not-found" | "timeout" | "error"; message: string };
