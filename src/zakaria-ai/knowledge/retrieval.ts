import {
  type KnowledgeCategory,
  type KnowledgeDocument,
  type KnowledgeModuleMap,
  type RetrievalResult,
  PROVENANCE_BY_CATEGORY,
} from "./types";
import { islamicModule } from "./islamic";
import { quranModule } from "./quran";
import { hadithModule } from "./hadith";
import { worshipModule } from "./worship";
import { tablighModule } from "./tabligh";
import { zakariaModule } from "./zakaria";
import { ridaModule } from "./rida";
import { communityModule } from "./community";
import { requiresQualifiedEditorialReview, validateLessonEditorialRecord } from "./editorial-review";
import { isOfficialSourceReviewFresh } from "../../../supabase/functions/_shared/source-freshness.ts";

/**
 * Knowledge-base retrieval layer.
 *
 * Searches all eight knowledge modules for documents relevant to a question.
 * Only approved, verified documents are returned. General Islamic sources
 * and official Zakaria sources are kept in separate provenance groups so
 * callers can distinguish them.
 *
 * Official Zakaria and Rida directory records are source-linked and reviewed.
 * Curated Tabligh learning includes the Six Points and Five Masjid A'maals;
 * these are movement-specific educational frameworks, not universal legal rulings.
 * Dynamic local data is never guessed.
 */

const modules: KnowledgeModuleMap = {
  islamic: islamicModule,
  quran: quranModule,
  hadith: hadithModule,
  worship: worshipModule,
  tabligh: tablighModule,
  zakaria: zakariaModule,
  rida: ridaModule,
  community: communityModule,
};

const DEFAULT_RESULT_LIMIT = 5;
const MAX_RESULT_LIMIT = 10;

const ALL_CATEGORIES: KnowledgeCategory[] = [
  "islamic",
  "quran",
  "hadith",
  "worship",
  "tabligh",
  "zakaria",
  "rida",
  "community",
];

export function isVerified(doc: KnowledgeDocument): boolean {
  return (
    doc.approved === true &&
    doc.verificationStatus === "verified" &&
    !!doc.approvedBy?.trim() &&
    !!doc.sourceTitle.trim() &&
    !!doc.title.trim() &&
    !!doc.content.trim() &&
    (!requiresQualifiedEditorialReview(doc.category) || validateLessonEditorialRecord(doc.editorialReview, {
      lessonId: doc.id,
      sourceTitle: doc.sourceTitle,
      sourceReference: doc.sourceReference?.kind === "url" ? doc.sourceReference.url : doc.sourceReference?.reference,
      content: doc.content,
    }).eligible)
  );
}

export function hasValidProvenance(doc: KnowledgeDocument): boolean {
  const expected = PROVENANCE_BY_CATEGORY[doc.category];
  if (expected === undefined) return false;

  // Rida records may be sourced either from Zakaria Masjid itself or from
  // the independently official Rida school / nursery domains. Keep those
  // source classes distinct; do not force school records into mosque provenance.
  const provenanceMatches = doc.category === "rida"
    ? doc.provenance === "official-zakaria" || doc.provenance === "official-rida"
    : doc.provenance === expected;
  if (!provenanceMatches) return false;

  // Fail closed: every retrievable record needs a non-empty source and an
  // explicit review date. Approval metadata alone is not evidence provenance.
  if (!doc.lastCheckedAt || !/^\d{4}-\d{2}-\d{2}$/.test(doc.lastCheckedAt) || !doc.sourceReference) return false;
  const checkedDate = new Date(doc.lastCheckedAt + "T00:00:00Z");
  if (!Number.isFinite(checkedDate.getTime()) || checkedDate.toISOString().slice(0, 10) !== doc.lastCheckedAt) return false;

  if ((doc.provenance === "official-zakaria" || doc.provenance === "official-rida") &&
      !isOfficialSourceReviewFresh(doc.lastCheckedAt)) return false;

  if (doc.sourceReference.kind === "text") {
    return (
      doc.category === "tabligh" &&
      doc.provenance === "tabligh" &&
      !!doc.sourceReference.reference?.trim()
    );
  }

  if (doc.sourceReference.kind !== "url" || typeof doc.sourceReference.url !== "string") return false;

  let sourceUrl: URL;
  try {
    sourceUrl = new URL(doc.sourceReference.url);
  } catch {
    return false;
  }
  if (sourceUrl.protocol !== "https:" || sourceUrl.username || sourceUrl.password ||
      sourceUrl.port || sourceUrl.search || sourceUrl.hash || sourceUrl.toString() !== doc.sourceReference.url) return false;

  if (doc.category === "rida") {
    if (sourceUrl.hostname === "www.zakariamasjid.org.uk") {
      return doc.provenance === "official-zakaria";
    }
    const officialRidaHosts = new Set(["rbhs.org.uk", "rghs.org.uk", "ridanursery.org.uk"]);
    return doc.provenance === "official-rida" && officialRidaHosts.has(sourceUrl.hostname);
  }

  if (expected !== "official-zakaria") return true;
  return sourceUrl.hostname === "www.zakariamasjid.org.uk";
}

const STOP_WORDS = new Set([
  "the", "and", "for", "are", "you", "what", "where", "when", "how", "can",
  "could", "would", "please", "tell", "me", "about", "does", "do", "is", "a",
  "an", "to", "of", "in", "at", "on", "i", "my", "we", "our", "it", "from",
  "with", "get", "find", "want", "need", "give", "show", "this", "that", "their",
  // Retrieval scaffolding, not meaningful subject terms. Do not match a
  // nonsense query merely because a source mentions a local record.
  "no", "matching", "local", "record",
]);

function tokenize(value: string): string[] {
  return value.toLowerCase().replace(/['’‘]/g, "").replace(/[^\p{L}\p{N}]/gu, " ").split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function relevanceScore(doc: KnowledgeDocument, query: string): number {
  const queryTokens = [...new Set(tokenize(query))];
  if (queryTokens.length === 0) return 0;
  const titleTokens = new Set(tokenize(doc.title));
  const contentTokens = new Set(tokenize(doc.content));
  const keywordTokens = new Set((doc.keywords ?? []).flatMap(tokenize));
  let score = 0;
  for (const token of queryTokens) {
    if (titleTokens.has(token)) score += 4;
    if (keywordTokens.has(token)) score += 3;
    if (contentTokens.has(token)) score += 1;
  }
  // Exact keyword phrases are especially useful for terms such as "prayer times".
  const normalizedQuery = query.toLowerCase().trim();
  if (normalizedQuery.length > 2 && (doc.keywords ?? []).some((keyword) => keyword.toLowerCase().includes(normalizedQuery))) {
    score += 5;
  }
  return score;
}

export function retrieveKnowledge(
  question: string,
  category?: KnowledgeCategory,
  limit = DEFAULT_RESULT_LIMIT,
): RetrievalResult {
  // Treat runtime inputs as untrusted even though TypeScript callers are typed.
  // This function is also used at boundaries where values may come from JSON.
  const requestedCategory = category as unknown;
  const categoryIsValid = requestedCategory === undefined ||
    (typeof requestedCategory === "string" && ALL_CATEGORIES.includes(requestedCategory as KnowledgeCategory));
  const searchCategories: KnowledgeCategory[] = categoryIsValid
    ? (category ? [category] : ALL_CATEGORIES)
    : [];
  const safeQuestion = typeof question === "string" ? question.slice(0, 2000) : "";
  const safeLimit = typeof limit === "number" && Number.isFinite(limit)
    ? Math.max(1, Math.min(MAX_RESULT_LIMIT, Math.floor(limit)))
    : DEFAULT_RESULT_LIMIT;

  const results = searchCategories
    .flatMap((cat) => modules[cat])
    .filter(isVerified)
    .filter(hasValidProvenance)
    .map((doc) => ({ doc, score: relevanceScore(doc, safeQuestion) }))
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score || a.doc.id.localeCompare(b.doc.id))
    .slice(0, safeLimit)
    .map((item) => item.doc);

  if (results.length > 0) {
    return {
      documents: results,
      status: "found",
      message: `${results.length} verified document(s) found.`,
      categoriesSearched: searchCategories,
    };
  }

  return {
    documents: [],
    status: "unavailable",
    message:
      categoryIsValid
        ? "Verified information is not currently available. Please check back when the knowledge base has been populated with reviewed content."
        : "The requested knowledge category is not recognised. Please choose a supported category.",
    categoriesSearched: searchCategories,
  };
}

export function getModuleStatus(): Record<KnowledgeCategory, number> {
  return ALL_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat] = modules[cat].length;
      return acc;
    },
    {} as Record<KnowledgeCategory, number>,
  );
}

export { ALL_CATEGORIES as ALL_KNOWLEDGE_CATEGORIES };
