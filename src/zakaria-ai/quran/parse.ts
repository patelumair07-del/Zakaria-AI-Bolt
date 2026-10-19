/**
 * Parses Qur'an verse references from user messages.
 *
 * Only extracts references that are explicit and unambiguous — e.g.
 * "2:255", "Surah 2 verse 255", "Al-Baqarah 255". Does not guess which
 * verse a vague question refers to. Returns null when no clear
 * reference is found, so the caller can skip the API lookup entirely.
 */

import { getSurahMeta } from "./surahs";
import type { QuranRef } from "./types";

/**
 * Recognised patterns for a numeric surah:ayah reference.
 * Captures surah and ayah as named groups.
 */
const REF_PATTERNS: RegExp[] = [
  /\b(?:surah\s*)?(\d{1,3})\s*[:.，，]\s*(\d{1,3})\b/i,
  /\b(?:surah\s*)(\d{1,3})\s+(?:verse|ayah|ayat|v\.?)\s+(\d{1,3})\b/i,
  /\bquran\s*(\d{1,3})\s*[:.]\s*(\d{1,3})\b/i,
];

export function parseQuranRef(message: string): QuranRef | null {
  for (const pattern of REF_PATTERNS) {
    const match = message.match(pattern);
    if (!match) continue;
    const surah = parseInt(match[1], 10);
    const ayah = parseInt(match[2], 10);

    if (!isValidRef(surah, ayah)) continue;

    return { surah, ayah };
  }

  return null;
}

export function isValidRef(surah: number, ayah: number): boolean {
  if (!Number.isInteger(surah) || !Number.isInteger(ayah)) return false;
  if (surah < 1 || surah > 114) return false;
  if (ayah < 1) return false;

  const meta = getSurahMeta(surah);
  if (!meta) return false;

  return ayah <= meta.numberOfAyahs;
}
