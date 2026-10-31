/**
 * Narrow, server-only lookup for an explicitly cited hadith reference.
 * The official API key must be held in the Supabase Edge Function environment.
 * No search-by-topic, guessed numbering, or synthesized grading is attempted.
 */
export interface ExplicitHadithReference {
  collectionSlug: "bukhari" | "muslim" | "abudawud" | "tirmidhi" | "nasai" | "ibnmajah";
  collectionName: string;
  hadithNumber: string;
}

export interface RetrievedHadith {
  reference: string;
  collectionSlug: ExplicitHadithReference["collectionSlug"];
  collectionName: string;
  hadithNumber: string;
  englishText: string;
  chapterTitle?: string;
  chapterNumber?: string;
  grades: Array<{ grader: string; grade: string }>;
  sourceUrl: string;
}

export type HadithLookupResult =
  | { ok: true; hadith: RetrievedHadith }
  | { ok: false; reason: "not-configured" | "not-found" | "invalid-response" | "timeout" | "unavailable" };

interface CollectionDefinition {
  slug: ExplicitHadithReference["collectionSlug"];
  label: string;
  pattern: RegExp;
}

const COLLECTIONS: CollectionDefinition[] = [
  { slug: "bukhari", label: "Sahih al-Bukhari", pattern: /\b(?:(?:sahih)\s+)?(?:al[-\s]?)?bukhari\b(?:\s+(?:hadith|hadeeth))?\s*(?:(?:no\.?|number|#)\s*)?(\d{1,6})\b/gi },
  { slug: "muslim", label: "Sahih Muslim", pattern: /\b(?:(?:sahih)\s+)?(?:al[-\s]?)?muslim\b(?:\s+(?:hadith|hadeeth))?\s*(?:(?:no\.?|number|#)\s*)?(\d{1,6})\b/gi },
  { slug: "abudawud", label: "Sunan Abu Dawud", pattern: /\b(?:(?:sunan)\s+)?abu[\s-]+(?:daaw?ud|dawud)\b(?:\s+(?:hadith|hadeeth))?\s*(?:(?:no\.?|number|#)\s*)?(\d{1,6})\b/gi },
  { slug: "tirmidhi", label: "Jami at-Tirmidhi", pattern: /\b(?:(?:jami|sunan)\s+(?:at[-\s]?)?)?(?:al[-\s]?)?tirmidhi\b(?:\s+(?:hadith|hadeeth))?\s*(?:(?:no\.?|number|#)\s*)?(\d{1,6})\b/gi },
  { slug: "nasai", label: "Sunan an-Nasa'i", pattern: /\b(?:(?:sunan)\s+)?(?:an[-\s]?)?nasa['’]?i\b(?:\s+(?:hadith|hadeeth))?\s*(?:(?:no\.?|number|#)\s*)?(\d{1,6})\b/gi },
  { slug: "ibnmajah", label: "Sunan Ibn Majah", pattern: /\b(?:(?:sunan)\s+)?ibn[\s-]+maja?h\b(?:\s+(?:hadith|hadeeth))?\s*(?:(?:no\.?|number|#)\s*)?(\d{1,6})\b/gi },
];

const OTHER_COLLECTION_PATTERN = /\b(?:abu\s+nu['’]?aym|ahmad\s+ibn\s+hanbal|musnad\s+ahmad|muwatta(?:\s+malik)?|malik['’]?s\s+muwatta|ibn\s+hibban|ibn\s+hanbal|al[-\s]?bayhaqi|bayhaqi|al[-\s]?tabarani|tabarani|darimi|ad[-\s]?darimi|sunan\s+al[-\s]?daraqutni|daraqutni)\b(?:\s+(?:hadith|hadeeth))?\s*(?:(?:no\.?|number|#)\s*)?(\d{1,6})\b/i;
const GENERIC_REFERENCE_PATTERN = /\b(?:hadith|hadeeth|narration)\s*(?:(?:no\.?|number|#)\s*)?\d{1,6}\b/gi;
const API_BASE = "https://api.sunnah.com/v1";
const API_HOST = "api.sunnah.com";
const LOOKUP_TIMEOUT_MS = 5_000;
const MAX_RESPONSE_BYTES = 64 * 1024;
const MAX_TEXT_LENGTH = 12_000;
const MAX_CHAPTER_LENGTH = 240;
const MAX_GRADES = 8;
const MAX_GRADE_FIELD_LENGTH = 120;

/** Return true for an explicitly numbered hadith citation, even if ambiguous/unsupported. */
export function hasExplicitHadithReference(message: string): boolean {
  GENERIC_REFERENCE_PATTERN.lastIndex = 0;
  const genericMatch = GENERIC_REFERENCE_PATTERN.test(message);
  GENERIC_REFERENCE_PATTERN.lastIndex = 0;
  return genericMatch ||
    COLLECTIONS.some(({ pattern }) => {
      pattern.lastIndex = 0;
      return pattern.test(message);
    }) || OTHER_COLLECTION_PATTERN.test(message);
}

/** Only one supported, explicit collection + number is safe to look up. */
export function parseExplicitHadithReference(message: string): ExplicitHadithReference | null {
  const matches: ExplicitHadithReference[] = [];
  for (const definition of COLLECTIONS) {
    definition.pattern.lastIndex = 0;
    for (const match of message.matchAll(definition.pattern)) {
      const hadithNumber = match[1];
      if (!hadithNumber || !/^[1-9]\d{0,5}$/.test(hadithNumber)) continue;
      matches.push({
        collectionSlug: definition.slug,
        collectionName: definition.label,
        hadithNumber,
      });
    }
  }
  const unique = new Map(matches.map((item) => [`${item.collectionSlug}:${item.hadithNumber}`, item]));
  if (unique.size !== 1) return null;
  // Multiple mentions of the same exact reference are still unambiguous.
  const only = [...unique.values()][0];
  const other = OTHER_COLLECTION_PATTERN.exec(message);
  if (other) return null;
  const generic = [...message.matchAll(GENERIC_REFERENCE_PATTERN)];
  const genericNumbers = generic.map((match) => match[0].match(/\d{1,6}/)?.[0]).filter((item): item is string => Boolean(item));
  if (genericNumbers.some((number) => number !== only.hadithNumber)) return null;
  return only;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readBoundedJson(response: Response): Promise<unknown> {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > MAX_RESPONSE_BYTES) {
    throw new Error("response-too-large");
  }
  if (!response.body) throw new Error("empty-body");

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let byteLength = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      byteLength += value.byteLength;
      if (byteLength > MAX_RESPONSE_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new Error("response-too-large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}

function safeTrimmed(value: unknown, maxLength = MAX_CHAPTER_LENGTH): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/\u0000/g, "").trim();
  if (!cleaned || cleaned.length > maxLength) return undefined;
  return cleaned;
}

function canonicalNumber(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();
  if (!/^\d{1,6}$/.test(text)) return null;
  return String(Number(text));
}

function parseApiHadith(value: unknown, reference: ExplicitHadithReference): RetrievedHadith | null {
  if (!isRecord(value)) return null;
  // The documented API returns a Hadith object directly. Accept a single `data`
  // object only if an API gateway wraps it, while keeping field validation strict.
  const body = isRecord(value.data) ? value.data : value;
  const collection = safeTrimmed(body.collection, 80)?.toLowerCase();
  const hadithNumber = canonicalNumber(body.hadithNumber);
  if (collection !== reference.collectionSlug || hadithNumber !== reference.hadithNumber) return null;
  if (!Array.isArray(body.hadith)) return null;
  const english = body.hadith.find((item) => isRecord(item) && typeof item.lang === "string" && item.lang.toLowerCase() === "en");
  if (!isRecord(english)) return null;
  const englishText = safeTrimmed(english.body, MAX_TEXT_LENGTH);
  if (!englishText) return null;

  const chapterTitle = safeTrimmed(english.chapterTitle);
  const chapterNumberValue = canonicalNumber(english.chapterNumber);
  const grades: RetrievedHadith["grades"] = [];
  if (Array.isArray(body.grades)) {
    for (const item of body.grades.slice(0, MAX_GRADES)) {
      if (!isRecord(item)) continue;
      const grade = safeTrimmed(item.grade, MAX_GRADE_FIELD_LENGTH);
      const grader = safeTrimmed(item.graded_by, MAX_GRADE_FIELD_LENGTH);
      if (grade && grader) grades.push({ grader, grade });
    }
  }

  const sourceUrl = `https://sunnah.com/${reference.collectionSlug}:${reference.hadithNumber}`;
  return {
    reference: `${reference.collectionName} ${reference.hadithNumber}`,
    collectionSlug: reference.collectionSlug,
    collectionName: reference.collectionName,
    hadithNumber: reference.hadithNumber,
    englishText,
    ...(chapterTitle ? { chapterTitle } : {}),
    ...(chapterNumberValue ? { chapterNumber: chapterNumberValue } : {}),
    grades,
    sourceUrl,
  };
}

/** Server-only fetch; requires an official API key and returns no model-generated text. */
export async function lookupHadithByReference(
  reference: ExplicitHadithReference,
  apiKey: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<HadithLookupResult> {
  // Enforce the allowlist at runtime too: TypeScript types do not validate
  // values at an Edge Function boundary or from future JavaScript callers.
  const allowedCollection = COLLECTIONS.find((item) => item.slug === reference?.collectionSlug);
  const safeNumber = canonicalNumber(reference?.hadithNumber);
  if (!allowedCollection || reference.collectionName !== allowedCollection.label || !safeNumber || safeNumber !== reference.hadithNumber) {
    return { ok: false, reason: "invalid-response" };
  }
  if (!apiKey?.trim()) return { ok: false, reason: "not-configured" };
  const url = `${API_BASE}/collections/${allowedCollection.slug}/hadiths/${safeNumber}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const response = await fetchFn(url, {
      method: "GET",
      headers: { Accept: "application/json", "X-API-Key": apiKey.trim() },
      signal: controller.signal,
      redirect: "error",
    });
    if (!response.ok) return { ok: false, reason: "unavailable" };
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) return { ok: false, reason: "invalid-response" };

    let payload: unknown;
    try {
      payload = await readBoundedJson(response);
    } catch (error) {
      if (error instanceof Error && error.message === "response-too-large") return { ok: false, reason: "invalid-response" };
      if (controller.signal.aborted) return { ok: false, reason: "timeout" };
      return { ok: false, reason: "invalid-response" };
    }
    const hadith = parseApiHadith(payload, reference);
    return hadith ? { ok: true, hadith } : { ok: false, reason: "not-found" };
  } catch {
    return controller.signal.aborted
      ? { ok: false, reason: "timeout" }
      : { ok: false, reason: "unavailable" };
  } finally {
    clearTimeout(timeout);
  }
}

/** Plain text answer assembled from the validated API record, not from an LLM. */
export function formatRetrievedHadith(hadith: RetrievedHadith): string {
  const lines = [
    `Retrieved hadith text (English translation): ${hadith.reference}`,
    "",
    hadith.englishText,
  ];
  if (hadith.chapterTitle) lines.push("", `Chapter: ${hadith.chapterTitle}${hadith.chapterNumber ? ` (chapter ${hadith.chapterNumber})` : ""}`);
  if (hadith.grades.length > 0) {
    lines.push("", "Grade information returned by the source:");
    for (const item of hadith.grades) lines.push(`- ${item.grade} — ${item.grader}`);
  } else {
    lines.push("", "The API response did not provide an authenticity grade for this record. I will not infer one.");
  }
  lines.push(
    "",
    `Source: Sunnah.com — ${hadith.sourceUrl}`,
    "This is a source retrieval, not an independent scholarly authentication or a fatwa. Hadith numbering and grades may differ by edition or grading authority. Ask a qualified scholar for interpretation or a ruling.",
  );
  return lines.join("\n");
}

export function formatHadithUnavailable(reason: Extract<HadithLookupResult, { ok: false }>["reason"]): string {
  const message = reason === "not-configured"
    ? "I can’t safely retrieve that hadith because the official hadith lookup is not configured yet. I won’t invent its wording, number, or grade. Please check the collection directly at https://sunnah.com/ and ask a qualified scholar if you need its authenticity or interpretation assessed."
    : reason === "not-found"
      ? "I couldn’t validate that exact collection and hadith number in the source response. I won’t guess the text or grade. Please check https://sunnah.com/ directly or ask a qualified scholar."
      : reason === "invalid-response"
        ? "The hadith source returned data that could not be validated safely, so I won’t quote it. Please check https://sunnah.com/ directly or ask a qualified scholar."
        : reason === "timeout"
          ? "The hadith source timed out, so I can’t verify that reference right now. I won’t guess its wording or grade. Please try again later or check https://sunnah.com/ directly."
          : "I couldn’t reach the hadith source, so I can’t verify that reference right now. I won’t guess its wording or grade. Please try again later or check https://sunnah.com/ directly.";
  return message;
}

/** Do not guess unsupported collection slugs or answer ambiguous numbered references. */
export function formatUnsupportedHadithReference(): string {
  return "I can only look up one explicit reference at a time, and the official lookup currently supports Sahih al-Bukhari, Sahih Muslim, Sunan Abu Dawud, Jami at-Tirmidhi, Sunan an-Nasa'i, and Sunan Ibn Majah. Please specify one collection and its hadith number. I won’t guess numbering across editions. For other collections, check the source directly and consult a qualified scholar.";
}

export const HADITH_API_HOST = API_HOST;
