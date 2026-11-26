/**
 * Citation safety scanner — post-response server-side check.
 *
 * Scans AI-generated text for citation patterns that should only appear
 * when the server has actually retrieved and verified the source. This is
 * a narrow, mechanical check: it does NOT verify religious meaning,
 * interpretation, or whether a quotation is accurate. It only flags
 * citation-shaped patterns that, per the safety rules, require server-side
 * retrieval to be present.
 *
 * What it can reliably detect:
 *  - Qur'an numeric references (e.g. "2:255", "Surah 3:200") with valid
 *    surah/ayah ranges.
 *  - Hadith collection names (Bukhari, Muslim, Abu Dawud, etc.) — always
 *    unsupported since hadith retrieval is not implemented.
 *  - Hadith authenticity grades (sahih, hasan, da'if) near hadith context.
 *
 * What it CANNOT detect:
 *  - Paraphrased Qur'an without numbers.
 *  - Fabricated hadith without standard collection names.
 *  - Whether a quotation correctly represents a verse or narration.
 *  - Whether an explanation of a ruling is accurate.
 *
 * The edge function (supabase/functions/zakaria-ai-chat/index.ts) mirrors
 * this logic inline because Deno cannot import from the Vite src/ directory.
 * The two copies must be kept consistent.
 */

export interface QuranRef {
  surah: number;
  ayah: number;
}

export interface CitationFinding {
  type: "quran-reference" | "hadith-collection" | "hadith-grade";
  snippet: string;
  reason: string;
}

export interface ScanResult {
  findings: CitationFinding[];
  hasFindings: boolean;
}

const SURAH_AYAH_COUNTS: Record<number, number> = {
  1: 7, 2: 286, 3: 200, 4: 176, 5: 120, 6: 165, 7: 206, 8: 75, 9: 129, 10: 109,
  11: 123, 12: 111, 13: 43, 14: 52, 15: 99, 16: 128, 17: 111, 18: 110, 19: 98,
  20: 135, 21: 112, 22: 78, 23: 118, 24: 64, 25: 77, 26: 227, 27: 93, 28: 88,
  29: 69, 30: 60, 31: 34, 32: 30, 33: 73, 34: 54, 35: 45, 36: 83, 37: 182,
  38: 88, 39: 75, 40: 85, 41: 54, 42: 53, 43: 89, 44: 59, 45: 37, 46: 35,
  47: 38, 48: 29, 49: 18, 50: 45, 51: 60, 52: 49, 53: 62, 54: 55, 55: 78,
  56: 96, 57: 29, 58: 22, 59: 24, 60: 13, 61: 14, 62: 11, 63: 11, 64: 18,
  65: 12, 66: 12, 67: 30, 68: 52, 69: 52, 70: 44, 71: 28, 72: 28, 73: 20,
  74: 56, 75: 40, 76: 31, 77: 50, 78: 40, 79: 46, 80: 42, 81: 29, 82: 19,
  83: 36, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26, 89: 30, 90: 20, 91: 15,
  92: 21, 93: 11, 94: 8, 95: 8, 96: 19, 97: 5, 98: 8, 99: 8, 100: 11, 101: 11,
  102: 8, 103: 3, 104: 9, 105: 5, 106: 4, 107: 7, 108: 3, 109: 6, 110: 3,
  111: 5, 112: 4, 113: 5, 114: 6,
};

function isValidQuranRef(surah: number, ayah: number): boolean {
  if (!Number.isInteger(surah) || !Number.isInteger(ayah)) return false;
  if (surah < 1 || surah > 114) return false;
  if (ayah < 1) return false;
  const max = SURAH_AYAH_COUNTS[surah];
  return max !== undefined && ayah <= max;
}

const WORD_BOUNDARY = "\\b";

function quranRefPatterns(): RegExp[] {
  return [
    new RegExp(`${WORD_BOUNDARY}(?:surah\\s*)?(\\d{1,3})\\s*[:.]\\s*(\\d{1,3})${WORD_BOUNDARY}`, "gi"),
    new RegExp(`${WORD_BOUNDARY}(?:surah\\s*)(\\d{1,3})\\s+(?:verse|ayah|ayat|v\\.?)\\s+(\\d{1,3})${WORD_BOUNDARY}`, "gi"),
    new RegExp(`${WORD_BOUNDARY}quran\\s*(\\d{1,3})\\s*[:.]\\s*(\\d{1,3})${WORD_BOUNDARY}`, "gi"),
  ];
}

function hasNearbyReligiousContext(text: string, start: number, end: number): boolean {
  const context = text.slice(Math.max(0, start - 96), Math.min(text.length, end + 40));
  return /\b(qur'?an|surah|ayah|ayat|verse|islam(?:ic)?|muslim|hadith|sahih|bukhari|prophet|allah|sunnah)\b/i.test(context);
}

function isTimeLikeReference(text: string, start: number, end: number): boolean {
  const before = text.slice(Math.max(0, start - 64), start);
  const after = text.slice(end, Math.min(text.length, end + 16));
  return (
    /^\s*(?:a\.?m\.?|p\.?m\.?)\b/i.test(after) ||
    /\b(?:time|class|meeting|lesson|prayer|session|event|appointment)\b[^.!?]{0,48}\b(?:is|will be|at|around|from|until|till|between|starts?|starting|begins?|beginning|ends?|ending|scheduled for|:)\s*$/i.test(before)
  );
}

export function findQuranReferences(text: string): QuranRef[] {
  const refs: QuranRef[] = [];
  const seen = new Set<string>();
  for (const pattern of quranRefPatterns()) {
    for (const match of text.matchAll(pattern)) {
      const surah = parseInt(match[1], 10);
      const ayah = parseInt(match[2], 10);
      if (!isValidQuranRef(surah, ayah)) continue;
      const key = `${surah}:${ayah}`;
      if (seen.has(key)) continue;
      // Bare "N:N" references are ambiguous: require nearby religious context
      // and reject time-like expressions even when religious context exists.
      // Explicit Surah/Qur'an prefixes remain high-confidence.
      const isPrefixed = /surah|quran/i.test(match[0]);
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (!isPrefixed && (!hasNearbyReligiousContext(text, start, end) || isTimeLikeReference(text, start, end))) continue;
      seen.add(key);
      refs.push({ surah, ayah });
    }
  }
  return refs;
}

function hadithCollectionPatterns(): RegExp[] {
  return [
    new RegExp(`${WORD_BOUNDARY}(sahih|sunan|jami(?:'|’)?\\s+)?\\s*(bukhari|muslim|abu\\s+dawud|abu\\s+daawud|tirmidhi|tirmidhiy|an[-\\s]?nasa['’]?i|nasai|ibn\\s+majah|malik['’]?s?\\s+muwatta|muwatta\\s+malik|ahmad|ibn\\s+hanbal|bayhaqi|ibn\\s+hibban|tabarani|abu\\s+nu['’]?aym)${WORD_BOUNDARY}`, "gi"),
    new RegExp(`${WORD_BOUNDARY}(sahih\\s+)?(al[-\\s]?bukhari|sahih\\s+muslim)${WORD_BOUNDARY}`, "gi"),
  ];
}

export function findHadithCollectionMentions(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const pattern of hadithCollectionPatterns()) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[0].toLowerCase().trim();
      if (seen.has(raw)) continue;
      seen.add(raw);
      found.push(match[0]);
    }
  }
  return found;
}

function hadithGradePatterns(): RegExp[] {
  return [
    new RegExp(`${WORD_BOUNDARY}(sahih|hasan|da['’]?if|weak|authentic|sound|fabricated|maudu['’]?|mawdu)\\s+(narration|hadith|report|chain|isnad|sanad|grading|grade|attribution)`, "gi"),
    new RegExp(`${WORD_BOUNDARY}(graded|classified|rated|ranked)\\s+(as\\s+)?(sahih|hasan|da['’]?if|weak|authentic|sound|fabricated|maudu['’]?|mawdu)${WORD_BOUNDARY}`, "gi"),
    new RegExp(`${WORD_BOUNDARY}(narration|hadith|report|chain|isnad|sanad)\\s+(is\\s+)?(sahih|hasan|da['’]?if|weak|authentic|sound|fabricated|maudu['’]?|mawdu)${WORD_BOUNDARY}`, "gi"),
  ];
}

export function findHadithGradeClaims(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const pattern of hadithGradePatterns()) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[0].toLowerCase().trim();
      if (seen.has(raw)) continue;
      seen.add(raw);
      found.push(match[0]);
    }
  }
  return found;
}

function excerpt(text: string, matchStr: string, radius = 20): string {
  const idx = text.toLowerCase().indexOf(matchStr.toLowerCase());
  if (idx === -1) return matchStr;
  const start = Math.max(0, idx - radius);
  const end = Math.min(text.length, idx + matchStr.length + radius);
  return text.slice(start, end).trim();
}

export function scanCitations(
  text: string,
  retrievedQuranRefs: QuranRef[] = [],
): ScanResult {
  const findings: CitationFinding[] = [];
  const retrievedKeys = new Set(retrievedQuranRefs.map((r) => `${r.surah}:${r.ayah}`));

  for (const ref of findQuranReferences(text)) {
    const key = `${ref.surah}:${ref.ayah}`;
    if (retrievedKeys.has(key)) continue;
    const snippet = excerpt(text, `${ref.surah}:${ref.ayah}`);
    findings.push({
      type: "quran-reference",
      snippet,
      reason: `Qur'an reference ${ref.surah}:${ref.ayah} appears in the response but was not retrieved by the server.`,
    });
  }

  for (const mention of findHadithCollectionMentions(text)) {
    const snippet = excerpt(text, mention);
    findings.push({
      type: "hadith-collection",
      snippet,
      reason: `Hadith collection "${mention}" mentioned but hadith retrieval is not implemented.`,
    });
  }

  for (const claim of findHadithGradeClaims(text)) {
    const snippet = excerpt(text, claim);
    findings.push({
      type: "hadith-grade",
      snippet,
      reason: `Hadith authenticity grade "${claim}" asserted but hadith retrieval is not implemented.`,
    });
  }

  return { findings, hasFindings: findings.length > 0 };
}

export function buildSafetyNotice(findings: CitationFinding[]): string {
  if (findings.length === 0) return "";
  const types = new Set(findings.map((f) => f.type));
  const parts: string[] = [];
  if (types.has("quran-reference")) {
    parts.push("one or more Qur'an references could not be verified");
  }
  if (types.has("hadith-collection") || types.has("hadith-grade")) {
    parts.push("hadith references could not be verified");
  }
  return `Note: ${parts.join(" and ")}. Please consult a qualified scholar or a verified source.`;
}

/**
 * Conservative fallback response used when the scanner detects unsupported
 * citations in the AI-generated text. Rather than appending a disclaimer
 * while leaving the unsupported citations presented as verified facts, the
 * entire response is replaced with a safe, honest message that does not
 * repeat the unsupported citations.
 *
 * The original user question is included as context so the fallback reads
 * naturally and addresses what was asked.
 */
export function buildCitationFallbackResponse(
  findings: CitationFinding[],
  retrievedSourceMeta: { reference: string } | null,
): string {
  const types = new Set(findings.map((f) => f.type));
  const hasQuran = types.has("quran-reference");
  const hasHadith = types.has("hadith-collection") || types.has("hadith-grade");

  const parts: string[] = [];

  if (hasQuran && hasHadith) {
    parts.push("I'm not able to verify the specific Qur'an and hadith references that appeared in my draft answer.");
  } else if (hasQuran) {
    parts.push("I'm not able to verify the specific Qur'an verse references that appeared in my draft answer.");
  } else if (hasHadith) {
    parts.push("I'm not able to verify the specific hadith references that appeared in my draft answer.");
  } else {
    parts.push("I'm not able to verify the specific references that appeared in my draft answer.");
  }

  parts.push(
    "Rather than present unverified references, I'd rather be honest: I cannot currently confirm those citations against a trusted source.",
  );

  if (hasHadith) {
    parts.push(
      "Hadith retrieval is not implemented yet, so I cannot verify individual narrations, collection references, book or hadith numbers, or authenticity grades.",
    );
  }

  if (retrievedSourceMeta) {
    parts.push(
      `I was able to retrieve one verified verse (${retrievedSourceMeta.reference}) from a trusted source, but I will not mix it with unverified references. If your question is about that verse specifically, please ask and I can share its text.`,
    );
  }

  parts.push(
    "For a reliable answer to your question, please consult a qualified scholar or a verified source. You can also rephrase your question without requesting specific references, and I'll explain the general teaching in my own words.",
  );

  return parts.join(" ");
}
