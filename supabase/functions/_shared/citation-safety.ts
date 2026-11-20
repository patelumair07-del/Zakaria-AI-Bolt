/**
 * Canonical citation safety scanner — shared by frontend tests and Edge Function.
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
 *  - Hadith collection names (Bukhari, Muslim, Abu Dawud, etc.), explicit
 *    hadith numbers and authenticity grades when they appear in model-generated
 *    text without a source record attached to that response. Exact numbered
 *    requests use a separate server-only retrieval path and return its source
 *    text directly; that record is never fed back to this model prompt.
 *
 * What it CANNOT detect:
 *  - Paraphrased Qur'an without numbers.
 *  - Fabricated hadith paraphrases that avoid the recognized patterns.
 *  - Whether a quotation correctly represents a verse or narration.
 *  - Whether an explanation of a ruling is accurate.
 *
 * This is the single canonical implementation imported by both the browser
 * test surface and the Supabase Edge Function. Keep all citation checks here
 * so client-side tests and production server behavior cannot silently drift.
 */

export interface QuranRef {
  surah: number;
  ayah: number;
}

export interface CitationFinding {
  type: "quran-reference" | "hadith-collection" | "hadith-grade" | "hadith-reference" | "hadith-attribution";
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

export function findQuranReferences(text: string): QuranRef[] {
  const refs: QuranRef[] = [];
  const seen = new Set<string>();
  const lower = text.toLowerCase();
  const hasReligiousContext = /\b(qur'?an|surah|ayah|ayat|verse|hadith|prophet|islam|muslim|sunnah|deen|religion)\b/i.test(lower);
  for (const pattern of quranRefPatterns()) {
    for (const match of text.matchAll(pattern)) {
      const surah = parseInt(match[1], 10);
      const ayah = parseInt(match[2], 10);
      if (!isValidQuranRef(surah, ayah)) continue;
      const key = `${surah}:${ayah}`;
      if (seen.has(key)) continue;
      // The bare "N:N" pattern (no surah/quran prefix) is ambiguous — it
      // could be a time, ratio, or date. Only flag it when the surrounding
      // text contains a religious-context keyword. Prefixed patterns are
      // always high-confidence.
      const isPrefixed = /surah|quran/i.test(match[0]);
      if (!isPrefixed && !hasReligiousContext) continue;
      // A clock time such as "3:15 PM" is not a verse reference, even if
      // the answer also mentions a Qur'an lesson elsewhere.
      const nearby = text.slice(Math.max(0, (match.index ?? 0) - 12), Math.min(text.length, (match.index ?? 0) + match[0].length + 12));
      if (/^\s*(?:am|pm)\b/i.test(nearby.slice(match[0].length)) || /\b\d{1,2}\s*:\s*\d{2}\s*(?:am|pm)\b/i.test(nearby)) continue;
      seen.add(key);
      refs.push({ surah, ayah });
    }
  }
  return refs;
}

/**
 * Fail closed for impossible *explicit* Qur'an references in AI-generated
 * answers. The normal verse extractor returns valid references only, so a
 * fabricated "Surah 2:999" used to escape the citation scanner.
 *
 * Require an explicit Qur'an/surah prefix to avoid treating clock times,
 * ratios and lesson numbers as religious citations.
 */
export function findInvalidQuranReferences(text: string): QuranRef[] {
  const patterns = [
    /\b(?:qur['’]?an|koran|surah)\s*(\d{1,6})\s*[:.]\s*(\d{1,6})\b/gi,
    /\b(?:qur['’]?an|koran|surah)\s*(\d{1,6})\s+(?:verse|ayah|ayat|v\.?)\s*(\d{1,6})\b/gi,
  ];
  const seen = new Set<string>();
  const invalid: QuranRef[] = [];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const surah = Number(match[1]), ayah = Number(match[2]);
      if (isValidQuranRef(surah, ayah)) continue;
      const key = `${surah}:${ayah}`;
      if (seen.has(key)) continue;
      seen.add(key);
      invalid.push({ surah, ayah });
    }
  }
  return invalid;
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


function hadithReferencePatterns(): RegExp[] {
  return [
    /\b(?:hadith|hadeeth|narration)\s*(?:(?:no\.?|number|#)\s*)?\d{1,6}\b/gi,
    /\b(?:book|chapter)\s*\d{1,4}\s*[,;:]?\s*(?:hadith|hadeeth)\s*(?:no\.?|number|#)?\s*\d{1,6}\b/gi,
  ];
}

export function findHadithReferenceMentions(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const pattern of hadithReferencePatterns()) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[0].toLowerCase().trim();
      if (seen.has(raw)) continue;
      seen.add(raw);
      found.push(match[0]);
    }
  }
  // Prefer a longer compound citation such as "Book 2, hadith 45" over
  // its overlapping inner match "hadith 45".
  return found.filter((item) => !found.some((other) => other.length > item.length && other.toLowerCase().includes(item.toLowerCase())));
}

function hadithAttributionPatterns(): RegExp[] {
  return [
    /\b(?:the\s+)?(?:Prophet|Messenger of Allah|Messenger|Rasulullah|Rasul Allah)(?:\s*(?:ﷺ|ﷻ)|\s*\([^)]{0,60}\)|\s*,?\s*(?:peace be upon him|PBUH))*\s+(?:said|stated|narrated|reported)\b/gi,
    /\b(?:the\s+)?hadith\s+(?:says|states|narrates|reports)\b/gi,
  ];
}

export function findHadithAttributionClaims(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const pattern of hadithAttributionPatterns()) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[0].toLowerCase().trim();
      if (seen.has(raw)) continue;
      seen.add(raw);
      found.push(match[0]);
    }
  }
  return found;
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

  // A model must not be able to invent impossible scripture references and
  // slip past the normal extractor's valid-chapter/verse range check.
  for (const ref of findInvalidQuranReferences(text)) {
    findings.push({
      type: "quran-reference",
      snippet: excerpt(text, `${ref.surah}:${ref.ayah}`),
      reason: `Qur'an reference ${ref.surah}:${ref.ayah} is outside the canonical verse boundaries.`,
    });
  }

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
      reason: `Hadith collection "${mention}" appears in generated text without a retrieved hadith source attached to this response.`,
    });
  }

  for (const claim of findHadithGradeClaims(text)) {
    const snippet = excerpt(text, claim);
    findings.push({
      type: "hadith-grade",
      snippet,
      reason: `Hadith authenticity grade "${claim}" appears in generated text without a retrieved source grade attached to this response.`,
    });
  }

  for (const mention of findHadithReferenceMentions(text)) {
    findings.push({
      type: "hadith-reference",
      snippet: excerpt(text, mention),
      reason: `Hadith reference "${mention}" appears in generated text without a retrieved hadith source attached to this response.`,
    });
  }

  for (const claim of findHadithAttributionClaims(text)) {
    findings.push({
      type: "hadith-attribution",
      snippet: excerpt(text, claim),
      reason: `A specific prophetic or hadith attribution "${claim}" appears without a verified hadith source.`,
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
  if (["hadith-collection", "hadith-grade", "hadith-reference", "hadith-attribution"].some((type) => types.has(type as CitationFinding["type"]))) {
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
  const hasHadith = ["hadith-collection", "hadith-grade", "hadith-reference", "hadith-attribution"].some((type) => types.has(type as CitationFinding["type"]));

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
      "No retrieved hadith source was attached to this generated draft, so I cannot confirm those particular collection references, hadith numbers, or authenticity grades. A separate exact-reference lookup may retrieve some numbered records, but it is not an independent scholarly authentication or a fatwa.",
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
