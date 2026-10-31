/**
 * Shared, dependency-free Qur'an reference parser.
 *
 * Both the browser and Supabase Edge Function use this parser so a reference
 * cannot be interpreted differently by the UI and production request path.
 * Surah/ayah bounds are injected because each runtime owns its metadata.
 */
export interface ParsedQuranReference {
  surah: number;
  ayah: number;
}

const INVERTED_REF_PATTERN = /\b(?:verse|ayah|ayat)\s+(\d{1,3})\s+(?:of|from|in)\s+(?:surah|surat)\s+(\d{1,3})\b/i;

const REF_PATTERNS: RegExp[] = [
  /\b(?:surah\s*)?(\d{1,3})\s*[:.，，]\s*(\d{1,3})\b/i,
  /\b(?:surah\s*)(\d{1,3})\s+(?:verse|ayah|ayat|v\.?)\s+(\d{1,3})\b/i,
  /\bquran\s*(\d{1,3})\s*[:. ]\s*(\d{1,3})\b/i,
];

function isLikelyClockTime(message: string, match: RegExpMatchArray): boolean {
  const start = match.index ?? 0;
  const end = start + match[0].length;
  const before = message.slice(Math.max(0, start - 20), start);
  const after = message.slice(end, end + 12);
  return (
    /\b(?:at|around|by|from|until|before|after)\s*$/i.test(before) ||
    /^\s*(?:a\.?m\.?|p\.?m\.?)\b/i.test(after)
  );
}

export function parseNumericQuranReference(
  message: string,
  isValidReference: (surah: number, ayah: number) => boolean,
): ParsedQuranReference | null {
  // Common natural wording: “ayah 255 of Surah 2”. The order is
  // ayah-then-surah, unlike a numeric 2:255 reference.
  const inverted = message.match(INVERTED_REF_PATTERN);
  if (inverted) {
    const ayah = Number.parseInt(inverted[1], 10);
    const surah = Number.parseInt(inverted[2], 10);
    if (isValidReference(surah, ayah)) return { surah, ayah };
  }
  for (const pattern of REF_PATTERNS) {
    const match = message.match(pattern);
    if (!match || isLikelyClockTime(message, match)) continue;
    const surah = Number.parseInt(match[1], 10);
    const ayah = Number.parseInt(match[2], 10);
    if (isValidReference(surah, ayah)) return { surah, ayah };
  }
  return null;
}
