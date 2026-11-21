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

/** Normalise numeric typography for reference matching, never displayed scripture. */
export function normaliseScriptureReferenceText(text: string): string {
  return text.replace(/[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g, digit => {
    const code = digit.charCodeAt(0);
    const base = code >= 0xff10 ? 0xff10 : code >= 0x06f0 ? 0x06f0 : 0x0660;
    return String(code - base);
  }).replace(/[\uff1a\u2236]/g, ":").replace(/[\u2018\u2019]/g, "'")
    // Translate only the labels of explicitly numbered references, not
    // scripture, arbitrary Arabic/Urdu prose or the user's displayed text.
    .replace(/(?:سور[هةۃ])(?=\s*\d+\s*[:.]\s*\d+)/gu, "Surah ")
    .replace(/(?:القرآن|قرآن|قران)(?=\s*\d+\s*[:.]\s*\d+)/gu, "Quran ");
}

/**
 * A dedicated Deen chat may accept a standalone colon-delimited verse
 * identifier or a simple display request. Do not use this to accept clock
 * appointments, decimal numbers, arbitrary ratios or general-purpose tasks.
 * Invalid or multiple references still reach the existing fail-closed gate.
 */
export function isStandaloneQuranReferenceRequest(message: string): boolean {
  const text = normaliseScriptureReferenceText(message).trim();
  return /^(?:(?:please\s+)?(?:show(?:\s+me)?|quote|read|display|give(?:\s+me)?)\s+)?(?:\(?\s*(?:(?:surah|surat|qur'?an|koran)\s*)?\d{1,6}\s*:\s*\d{1,6}\s*\)?)(?:\s*(?:,|and|&)\s*\(?\s*(?:(?:surah|surat|qur'?an|koran)\s*)?\d{1,6}\s*:\s*\d{1,6}\s*\)?)*[?!.\s]*$/i.test(text);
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
  message = normaliseScriptureReferenceText(message);
  // Explicit labels take precedence over neighbouring unlabelled clock times.
  const explicit = message.match(/\b(?:surah|surat|qur'?an|koran)\s*(\d{1,3})\s*[:.]\s*(\d{1,3})\b/i);
  if (explicit) {
    const surah = Number(explicit[1]), ayah = Number(explicit[2]);
    return isValidReference(surah, ayah) ? { surah, ayah } : null;
  }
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
