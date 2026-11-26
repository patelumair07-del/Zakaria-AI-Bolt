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

function isTimeLikeQuranReference(text: string, start: number, end: number): boolean {
  const before = text.slice(Math.max(0, start - 96), start);
  const after = text.slice(end, Math.min(text.length, end + 48));
  const hasClockSuffix = /^\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|hrs?|hours?|o['’]?clock|(?:GMT|UTC|BST|CET|CEST)\b)(?=\s|$|[.,;!?])/i.test(after);
  const hasTimeCueBefore = /\b(?:at|around|from|until|till|between|starts?|starting|begins?|beginning|ends?|ending|scheduled\s+(?:for|at)|time\s*:?)\s*$/i.test(before);
  const hasTemporalSubjectBefore =
    /\b(?:time|class|meeting|lesson|prayer|session|event|appointment)\b[^.!?]{0,64}\b(?:is|will be|at|around|from|until|till|between|starts?|starting|begins?|beginning|ends?|ending|scheduled\s+(?:for|at))\s*$/i.test(before) ||
    /\b(?:class|meeting|lesson|prayer|session|event|appointment)\s*$/i.test(before);
  const hasClockStatementBefore = /\b(?:it['’]?s|it is|the time is|currently|now)\s*$/i.test(before);
  const hasTimeOfDayAfter = /^\s*(?:(?:today|tonight|tomorrow|now)\b|in\s+the\s+(?:morning|afternoon|evening|night)\b|on\s+(?:mon|tue|wed|thu|fri|sat|sun)(?:day)?\b)/i.test(after);
  return hasClockSuffix || hasTimeCueBefore || hasTemporalSubjectBefore || hasClockStatementBefore || hasTimeOfDayAfter;
}

export function parseQuranRef(message: string): QuranRef | null {
  for (const pattern of REF_PATTERNS) {
    const globalPattern = new RegExp(pattern.source, pattern.flags + "g");
    for (const match of message.matchAll(globalPattern)) {
      const surah = parseInt(match[1], 10);
      const ayah = parseInt(match[2], 10);
      if (!isValidRef(surah, ayah)) continue;
      const start = match.index ?? 0;
      const end = start + match[0].length;
      const isPrefixed = /surah|quran/i.test(match[0]);
      if (!isPrefixed && isTimeLikeQuranReference(message, start, end)) continue;
      return { surah, ayah };
    }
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
