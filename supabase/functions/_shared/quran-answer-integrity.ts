/**
 * Fail-closed guards for explicit Qur'an references and direct translation
 * requests. This dependency-free module is shared by the Edge Function and
 * offline behavioural tests; it does not authenticate interpretation or tafsir.
 */
import { normaliseScriptureReferenceText, isStandaloneQuranReferenceRequest } from "./quran-reference.ts";

export type QuranReferenceIssue = "invalid" | "multiple";

const NUMERIC_REFERENCE = /\b(\d{1,6})\s*[:.]\s*(\d{1,6})\b/g;
const LABELLED_VERSE = /\b(?:surah|surat|qur'?an|quran)\s*(\d{1,6})\s+(?:verse|ayah|ayat|v\.?)\s*(\d{1,6})\b/gi;
const INVERTED_VERSE = /\b(?:verse|ayah|ayat)\s+(\d{1,6})\s+(?:of|from|in)\s+(?:surah|surat)\s+(\d{1,6})\b/gi;
const LABELLED_COLON = /\b(?:surah|surat|qur'?an|quran)\s*(\d{1,6})\s*[:.]\s*(\d{1,6})\b/gi;

function looksLikeClock(message: string, match: RegExpMatchArray): boolean {
  const start = match.index ?? 0;
  const before = message.slice(Math.max(0, start - 24), start);
  const after = message.slice(start + match[0].length, start + match[0].length + 12);
  return /^\s*(?:a\.?m\.?|p\.?m\.?)\b/i.test(after) ||
    /\b(?:at|around|by|from|until|before|after)\s*$/i.test(before);
}

/**
 * Inspect citation-like references in a user's *current* question.
 * A bare number such as a time is not treated as a reference unless the
 * message mentions Qur'anic sources or consists only of the numeric reference.
 */
export function inspectQuranReferenceIssue(
  message: string,
  valid: (surah: number, ayah: number) => boolean,
): QuranReferenceIssue | null {
  message = normaliseScriptureReferenceText(message);
  const refs = new Set<string>();
  let invalid = false;
  const hasQuranContext = /\b(?:surah|surat|qur'?an|quran|ayah|ayat|verse)\b/i.test(message);
  const onlyReference = isStandaloneQuranReferenceRequest(message) || /^\s*(?:\(?\d{1,6}\s*[:.]\s*\d{1,6}\)?)[\s?!.,]*$/i.test(message) ||
    /^\s*\d{1,6}\s*[:.]\s*\d{1,6}\s*(?:,|and|&)\s*\d{1,6}\s*[:.]\s*\d{1,6}[\s?!.,]*$/i.test(message);
  // Prefer labelled references, which are always intentional. Then inspect
  // unlabelled N:N text only if its use as a Qur'an reference is plausible.
  for (const [pattern, labelled] of [
    [LABELLED_VERSE, true], [LABELLED_COLON, true], [INVERTED_VERSE, true], [NUMERIC_REFERENCE, false],
  ] as const) {
    for (const match of message.matchAll(pattern)) {
      if (!labelled && !hasQuranContext && !onlyReference) continue;
      if (!labelled && looksLikeClock(message, match)) continue;
      const reversed = pattern === INVERTED_VERSE;
      const surah = Number(reversed ? match[2] : match[1]);
      const ayah = Number(reversed ? match[1] : match[2]);
      if (match[1].length > 3 || match[2].length > 3 || !valid(surah, ayah)) invalid = true;
      else refs.add(`${surah}:${ayah}`);
    }
  }
  if (invalid) return "invalid";
  if (refs.size > 1) return "multiple";
  return null;
}

/** Only route simple English translation displays around the model. */
export function wantsExactEnglishTranslation(message: string): boolean {
  const text = normaliseScriptureReferenceText(message).trim();
  if (/\b(?:explain|meaning|interpret|tafsir|context|lesson|compare|reflect|why|how|ruling|fatwa|arabic|transliterat\w*|recit\w*|audio)\b/i.test(text)) {
    return false;
  }
  if (isStandaloneQuranReferenceRequest(text) || /^\(?\d{1,3}\s*[:.]\s*\d{1,3}\)?[\s?!.,]*$/.test(text)) return true;
  if (/^\s*(?:surah|qur'?an|quran)\s*\d{1,3}\s+(?:verse|ayah|ayat)\s+\d{1,3}\s*[?.!]*$/i.test(text)) return true;
  if (/^\s*(?:surah|qur'?an|quran)\s*\d{1,3}\s*[:.]\s*\d{1,3}\s*[?.!]*$/i.test(text)) return true;
  if (/\b(?:show|quote|display|read|give|provide|write out|text of|english translation|translate|what does(?: the)? (?:qur'?an|quran|verse|ayah)|what (?:is|does) (?:surah|verse))\b/i.test(text)) return true;
  return false;
}

export function formatDirectQuranTranslation(verse: {
  surah: number;
  ayah: number;
  surahNameEnglish: string;
  englishText: string;
  translationName: string;
  sourceUrl: string;
}): string {
  return [
    `Surah ${verse.surahNameEnglish} (${verse.surah}:${verse.ayah})`,
    `English translation (${verse.translationName}, retrieved from alquran.cloud):`,
    `“${verse.englishText}”`,
    `Source record: ${verse.sourceUrl}`,
    "This is a retrieved English translation, not the Arabic Qur'an text, an independently authenticated tafsir, or a religious ruling. For interpretation or personal practice, check a recognised tafsir or ask a qualified scholar.",
  ].join("\n\n");
}

/** English-only endpoint must not be used to reconstruct Arabic or audio. */
export function asksForUnsupportedQuranFormat(message: string): boolean {
  return /\b(?:arabic(?: text| script| original)?|transliterat(?:e|ion|ions|ed)|romanis(?:e|ed|ation)|romaniz(?:e|ed|ation)|recit(?:e|ation|ations)|audio|play (?:me |the )?(?:verse|ayah)|listen to (?:the )?(?:verse|ayah))\b/i.test(message);
}

/**
 * Catch some direct *quotations* attributed to revelation without matching
 * exact text from the retrieved translation. This is intentionally narrow:
 * it does not certify a model's paraphrases, theological claims or tafsir.
 */
export function hasUnsupportedQuranQuotation(reply: string, retrievedTranslation?: string): boolean {
  const ATTRIBUTED_QUOTE = /\b(?:Allah|the Qur['’]?an|Quran|the verse|this verse|the ayah|this ayah)\s+(?:says|states|reads|declares)\s*[:—-]?\s*[“"]([^”"]{8,500})[”"]/gi;
  const source = retrievedTranslation?.replace(/\s+/g, " ").trim().toLocaleLowerCase("en-GB") ?? "";
  for (const match of reply.matchAll(ATTRIBUTED_QUOTE)) {
    const quoted = match[1].replace(/\s+/g, " ").trim().toLocaleLowerCase("en-GB");
    if (!source || !source.includes(quoted)) return true;
  }
  return false;
}
