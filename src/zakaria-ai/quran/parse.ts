/**
 * Parses Qur'an verse references from user messages.
 *
 * Only extracts references that are explicit and unambiguous — e.g.
 * "2:255", "Surah 2 verse 255", "Al-Baqarah 255". Does not guess which
 * verse a vague question refers to. Returns null when no clear
 * reference is found, so the caller can skip the API lookup entirely.
 */

import { isValidQuranVerse } from "./reference-boundary.ts";
import type { QuranRef } from "./types";
import { parseNumericQuranReference } from "../../../supabase/functions/_shared/quran-reference.ts";

/**
 * Extract an explicit numeric reference using the shared parser also used by
 * the Edge Function. Surah bounds are validated against the local metadata.
 */
export function parseQuranRef(message: string): QuranRef | null {
  return parseNumericQuranReference(message, isValidRef);
}

export function isValidRef(surah: number, ayah: number): boolean {
  return isValidQuranVerse(surah, ayah);
}
