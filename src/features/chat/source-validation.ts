import { isValidQuranVerse } from "../../zakaria-ai/quran/reference-boundary.ts";
import type { ChatSourceMeta } from "./types";

const MAX_SOURCE_LABEL_CHARS = 160;
const MAX_SOURCE_URL_CHARS = 500;
const ALQURAN_AYAH_PATH = /^\/v1\/ayah\/(\d{1,3}):(\d{1,3})\/en\.sahih$/;
const SUNNAH_HADITH_PATH = /^\/(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):([1-9]\d{0,5})$/;

const HADITH_REFERENCE_COLLECTION = {
  bukhari: /\bbukhari\b/i,
  muslim: /\bmuslim\b/i,
  abudawud: /\babu\s*dawud\b/i,
  tirmidhi: /\btirmidhi\b/i,
  nasai: /\bnasa(?:'|’)?i\b/i,
  ibnmajah: /\bibn\s*majah\b/i,
} as const;

/** Ensure the human-readable citation names the same record as its canonical URL. */
export function sourceReferenceMatchesUrl(reference: string, sourceUrl: string): boolean {
  let url: URL;
  try { url = new URL(sourceUrl); } catch { return false; }
  const label = reference.trim();
  if (!label) return false;

  if (url.hostname === "api.alquran.cloud") {
    const match = ALQURAN_AYAH_PATH.exec(url.pathname);
    if (!match) return false;
    const [, surah, ayah] = match;
    // A syntactically plausible 999:999 URL isn't evidence that such a verse
    // exists. Canonical decimal IDs and local surah boundaries are mandatory.
    const surahNumber = Number(surah);
    const ayahNumber = Number(ayah);
    if (surah !== String(surahNumber) || ayah !== String(ayahNumber) ||
        !isValidQuranVerse(surahNumber, ayahNumber)) return false;
    return new RegExp(`(^|[^0-9])${surah}\\s*:\\s*${ayah}([^0-9]|$)`).test(label);
  }

  if (url.hostname === "sunnah.com") {
    const match = SUNNAH_HADITH_PATH.exec(url.pathname);
    if (!match) return false;
    const [, collection, number] = match;
    const collectionPattern = HADITH_REFERENCE_COLLECTION[collection as keyof typeof HADITH_REFERENCE_COLLECTION];
    if (!collectionPattern.test(label)) return false;
    return new RegExp(`(^|[^0-9])${number}([^0-9]|$)`).test(label);
  }

  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validate source metadata before it can become a clickable link in the chat.
 * This is shared by fresh Edge Function responses and persisted conversation
 * records, so a URL rejected on first receipt cannot become trusted after reload.
 * A valid link proves only that allowlisted retrieval metadata was supplied;
 * it does not independently authenticate religious interpretation or a hadith.
 */
export function parseChatSourceMeta(value: unknown): ChatSourceMeta | undefined {
  if (!isRecord(value)) return undefined;
  const { reference, sourceUrl } = value;
  if (
    typeof reference !== "string" || reference.trim().length === 0 ||
    reference.length > MAX_SOURCE_LABEL_CHARS ||
    typeof sourceUrl !== "string" || sourceUrl.length > MAX_SOURCE_URL_CHARS
  ) return undefined;

  let url: URL;
  try { url = new URL(sourceUrl); } catch { return undefined; }

  const commonUrlSafe = url.protocol === "https:" && !url.port && !url.username && !url.password && !url.search && !url.hash;
  // URL() normalises values such as whitespace, host casing and explicit :443.
  // Require exact canonical serialization instead of silently accepting them.
  if (!commonUrlSafe || sourceUrl !== url.toString() || !sourceReferenceMatchesUrl(reference, sourceUrl)) return undefined;

  if (url.hostname === "api.alquran.cloud" && ALQURAN_AYAH_PATH.test(url.pathname)) {
    // Quran citations must carry the full retrieval-provenance contract. A
    // plausible URL alone is not enough to label a source as a translation.
    if (
      value.sourceKind !== "quran-translation" ||
      value.language !== "English" ||
      value.retrievalProvider !== "alquran.cloud" ||
      value.verificationScope !== "retrieval-only" ||
      typeof value.translation !== "string" || !value.translation.trim() ||
      value.translation.length > MAX_SOURCE_LABEL_CHARS
    ) return undefined;
    return {
      reference: reference.trim(),
      translation: value.translation.trim(),
      sourceUrl: url.toString(),
      sourceKind: value.sourceKind === "quran-translation" ? "quran-translation" : undefined,
      language: value.language === "English" ? "English" : undefined,
      retrievalProvider: value.retrievalProvider === "alquran.cloud" ? "alquran.cloud" : undefined,
      verificationScope: value.verificationScope === "retrieval-only" ? "retrieval-only" : undefined,
    };
  }

  if (
    url.hostname === "sunnah.com" && SUNNAH_HADITH_PATH.test(url.pathname) &&
    value.sourceKind === "hadith" && value.retrievalProvider === "sunnah.com" &&
    value.verificationScope === "retrieval-only"
  ) {
    const hadithGrade = typeof value.hadithGrade === "string" &&
      value.hadithGrade.trim().length > 0 && value.hadithGrade.length <= 240
      ? value.hadithGrade.trim()
      : undefined;
    return {
      reference: reference.trim(),
      sourceUrl: url.toString(),
      sourceKind: "hadith",
      retrievalProvider: "sunnah.com",
      verificationScope: "retrieval-only",
      ...(hadithGrade ? { hadithGrade } : {}),
    };
  }

  return undefined;
}

const REVIEWED_KNOWLEDGE_HOSTS = new Set([
  "www.zakariamasjid.org.uk", "rbhs.org.uk", "rghs.org.uk",
  "ridanursery.org.uk", "tablighi-jamaat.com", "cdn.tablighi-jamaat.com",
]);

/** Validate the reviewed knowledge records supplied to the model. This shows context availability, not which claims the model used or human approval of its answer. */
export function parseChatKnowledgeSources(value: unknown): import("./types").ChatKnowledgeSourceMeta[] {
  if (!Array.isArray(value)) return [];
  const result: import("./types").ChatKnowledgeSourceMeta[] = [];
  const seen = new Set<string>();
  for (const item of value.slice(0, 3)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const record = item as Record<string, unknown>;
    if (typeof record.title !== "string" || !record.title.trim() || record.title.length > MAX_SOURCE_LABEL_CHARS ||
        typeof record.sourceUrl !== "string" || record.sourceUrl.length > MAX_SOURCE_URL_CHARS ||
        typeof record.checkedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(record.checkedAt)) continue;
    const date = new Date(record.checkedAt + "T00:00:00Z");
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== record.checkedAt) continue;
    let url: URL;
    try { url = new URL(record.sourceUrl); } catch { continue; }
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
        url.toString() !== record.sourceUrl || !REVIEWED_KNOWLEDGE_HOSTS.has(url.hostname) || seen.has(url.toString())) continue;
    seen.add(url.toString());
    result.push({ title: record.title.trim(), sourceUrl: url.toString(), checkedAt: record.checkedAt });
  }
  return result;
}
