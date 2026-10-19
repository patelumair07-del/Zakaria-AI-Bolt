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

export function isVerified(doc: KnowledgeDocument): boolean {
  return (
    doc.approved === true &&
    doc.verificationStatus === "verified" &&
    !!doc.approvedBy?.trim() &&
    !!doc.sourceTitle.trim() &&
    !!doc.title.trim() &&
    !!doc.content.trim()
  );
}

export function hasValidProvenance(doc: KnowledgeDocument): boolean {
  const expected = PROVENANCE_BY_CATEGORY[doc.category];
  return expected !== undefined && doc.provenance === expected;
}

function matchesQuery(doc: KnowledgeDocument, query: string): boolean {
  const q = query.toLowerCase();
  return (
    doc.title.toLowerCase().includes(q) ||
    doc.content.toLowerCase().includes(q) ||
    (doc.subcategory?.toLowerCase().includes(q) ?? false)
  );
}

export function retrieveKnowledge(
  question: string,
  category?: KnowledgeCategory,
  limit = 5,
): RetrievalResult {
  const searchCategories: KnowledgeCategory[] = category
    ? [category]
    : ALL_CATEGORIES;

  const results = searchCategories
    .flatMap((cat) => modules[cat])
    .filter(isVerified)
    .filter(hasValidProvenance)
    .filter((doc) => matchesQuery(doc, question))
    .slice(0, limit);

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

export { ALL_CATEGORIES as ALL_KNOWLEDGE_CATEGORIES };
