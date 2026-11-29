import {rankApproved} from "../../features/rc56/knowledgePipeline.mjs";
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

/**
 * Knowledge-base retrieval layer.
 *
 * Searches all eight knowledge modules for documents relevant to a question.
 * Only approved, verified documents are returned. General Islamic sources
 * and official Zakaria sources are kept in separate provenance groups so
 * callers can distinguish them.
 *
 * All modules are currently empty — no fabricated content has been added.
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

function isValidTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHour = match[9] ? Number(match[9]) : 0;
  const offsetMinute = match[10] ? Number(match[10]) : 0;
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  if (
    month < 1 || month > 12 ||
    day < 1 || day > daysInMonth[month - 1] ||
    hour > 23 || minute > 59 || second > 59 ||
    offsetHour > 14 || offsetMinute > 59 ||
    (offsetHour === 14 && offsetMinute !== 0)
  ) return false;

  return Number.isFinite(Date.parse(value));
}

export function hasTraceableSource(doc: KnowledgeDocument): boolean {
  const reference = doc?.sourceReference;
  if (!reference || typeof reference !== "object") return false;

  if (reference.kind === "text") {
    return typeof reference.reference === "string" && reference.reference.trim().length > 0;
  }

  if (reference.kind === "url") {
    if (typeof reference.url !== "string" || !reference.url.trim()) return false;
    try {
      const url = new URL(reference.url);
      return url.protocol === "https:" && !url.username && !url.password && !!url.hostname;
    } catch {
      return false;
    }
  }

  return false;
}

export function isVerified(doc: KnowledgeDocument): boolean {
  return (
    !!doc && typeof doc === "object" &&
    doc.approved === true &&
    doc.verificationStatus === "verified" &&
    [doc.approvedBy, doc.sourceTitle, doc.title, doc.content].every(value => typeof value === "string" && value.trim().length > 0) &&
    isValidTimestamp(doc.approvedAt) &&
    isValidTimestamp(doc.lastCheckedAt) &&
    hasTraceableSource(doc)
  );
}

export function hasValidProvenance(doc: KnowledgeDocument): boolean {
  if (!doc || !Object.prototype.hasOwnProperty.call(PROVENANCE_BY_CATEGORY, doc.category)) return false;
  const expected = PROVENANCE_BY_CATEGORY[doc.category];
  return expected !== undefined && doc.provenance === expected;
}

export function retrieveKnowledge(
  question: string,
  category?: KnowledgeCategory,
  limit = 5,
): RetrievalResult {
  const searchCategories: KnowledgeCategory[] = category === undefined
    ? ALL_CATEGORIES
    : ALL_CATEGORIES.includes(category) ? [category] : [];

  // Quarantine duplicate IDs across the entire approved corpus, not just
  // within the requested category. A category filter must not bypass it.
  const corpus = ALL_CATEGORIES.flatMap(cat => modules[cat].filter(doc => !!doc && doc.category === cat))
    .filter(isVerified).filter(hasValidProvenance);
  const counts = new Map<string, number>();
  for (const doc of corpus) {
    if (typeof doc.id === "string" && doc.id.trim()) counts.set(doc.id, (counts.get(doc.id) ?? 0) + 1);
  }
  const eligible = corpus.filter(doc => counts.get(doc.id) === 1 && searchCategories.includes(doc.category));
  const results = rankApproved(question, eligible, limit);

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
      "Verified information is not currently available. Please check back when the knowledge base has been populated with reviewed content.",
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

export function countVerifiedDocuments(sourceModules: KnowledgeModuleMap): Record<KnowledgeCategory, number> {
  // Fail closed if a module is malformed at runtime. The static type protects
  // normal callers; this boundary also protects coverage reporting from a bad
  // import, test fixture or future data adapter.
  const safeModules = (sourceModules && typeof sourceModules === "object" ? sourceModules : {}) as Partial<KnowledgeModuleMap>;
  const corpus = ALL_CATEGORIES.flatMap(cat => {
    const records: unknown = safeModules[cat];
    return Array.isArray(records)
      ? records.filter((doc): doc is KnowledgeDocument => !!doc && typeof doc === "object" && doc.category === cat)
      : [];
  })
    .filter(isVerified)
    .filter(hasValidProvenance);
  const counts = new Map<string, number>();
  for (const doc of corpus) {
    if (typeof doc.id === "string" && doc.id.trim()) counts.set(doc.id, (counts.get(doc.id) ?? 0) + 1);
  }
  return ALL_CATEGORIES.reduce((acc, cat) => {
    acc[cat] = corpus.filter(doc => doc.category === cat && counts.get(doc.id) === 1).length;
    return acc;
  }, {} as Record<KnowledgeCategory, number>);
}

export function getVerifiedModuleStatus(): Record<KnowledgeCategory, number> {
  return countVerifiedDocuments(modules);
}

export { ALL_CATEGORIES as ALL_KNOWLEDGE_CATEGORIES };
