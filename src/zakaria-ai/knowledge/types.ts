/**
 * Knowledge-base document types.
 *
 * Defines the structure for source-linked documents in the curated knowledge base.
 * Official Zakaria records are maintained in the shared source file used by the
 * browser-side retrieval layer and the Supabase edge function.
 *
 * General Islamic sources and official Zakaria community sources are kept
 * in separate provenance groups so retrieval can distinguish them.
 */

export type KnowledgeCategory =
  | "islamic"
  | "quran"
  | "hadith"
  | "worship"
  | "tabligh"
  | "zakaria"
  | "rida"
  | "community";

export type KnowledgeProvenance =
  | "general-islamic"
  | "official-zakaria"
  | "official-rida"
  | "tabligh";

export type VerificationStatus =
  | "verified"
  | "pending-review"
  | "unverified";

export type SourceReference =
  | { kind: "url"; url: string }
  | { kind: "text"; reference: string };

import type { LessonEditorialRecord } from "./editorial-review";

export interface KnowledgeDocument {
  id: string;
  title: string;
  content: string;
  category: KnowledgeCategory;
  subcategory?: string;
  /** Search terms and common phrasings that help retrieve this document. */
  keywords?: string[];
  provenance: KnowledgeProvenance;
  sourceTitle: string;
  sourceReference?: SourceReference;
  /** For Qur'an records: translation name and edition, if applicable. */
  translationInfo?: {
    translator?: string;
    edition?: string;
    language: string;
  };
  /** For hadith records: authenticity grading and narrator chain reference. */
  authenticityGrade?: {
    grade: string;
    source?: string;
  };
  verificationStatus: VerificationStatus;
  lastCheckedAt?: string;
  approved: boolean;
  approvedBy?: string;
  approvedAt?: string;
  /** Required for religious lesson categories before retrieval. */
  editorialReview?: LessonEditorialRecord;
  language: "en" | "ur" | "ar" | "bn";
  createdAt: string;
  updatedAt: string;
}

export type KnowledgeModule = KnowledgeDocument[];

export interface KnowledgeModuleMap {
  islamic: KnowledgeModule;
  quran: KnowledgeModule;
  hadith: KnowledgeModule;
  worship: KnowledgeModule;
  tabligh: KnowledgeModule;
  zakaria: KnowledgeModule;
  rida: KnowledgeModule;
  community: KnowledgeModule;
}

export interface RetrievalResult {
  documents: KnowledgeDocument[];
  status: "found" | "not-found" | "unavailable";
  message: string;
  categoriesSearched: KnowledgeCategory[];
}

export const PROVENANCE_BY_CATEGORY: Record<KnowledgeCategory, KnowledgeProvenance> = {
  islamic: "general-islamic",
  quran: "general-islamic",
  hadith: "general-islamic",
  worship: "general-islamic",
  tabligh: "tabligh",
  zakaria: "official-zakaria",
  rida: "official-zakaria",
  community: "official-zakaria",
};

export const CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  islamic: "General Islamic Knowledge",
  quran: "Qur'an References",
  hadith: "Hadith References",
  worship: "Worship & Practice",
  tabligh: "Da'wah & Tabligh",
  zakaria: "Official Zakaria Masjid",
  rida: "Rida Boys & Rida Girls",
  community: "Community Activities",
};
