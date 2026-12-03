/**
 * Chat types shared between the demo logic and the UI layer.
 */

export type ChatRole = "user" | "assistant";

export type ChatStatus = "demo" | "live" | "loading" | "error";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  status: ChatStatus;
  timestamp: number;
  source?: ChatSourceMeta;
  /** Reviewed public-source records supplied as context to the AI for this reply. */
  knowledgeSources?: ChatKnowledgeSourceMeta[];
  retryable?: boolean;
  /** Edge provider replaced unsafe model citations with a fallback. */
  citationSafetyFallback?: boolean;
}

export interface ChatSourceMeta {
  reference: string;
  /** Present for Quran translation sources; absent for hadith source records. */
  translation?: string;
  sourceUrl: string;
  sourceKind?: "quran-translation" | "hadith";
  language?: "English";
  retrievalProvider?: "alquran.cloud" | "sunnah.com";
  verificationScope?: "retrieval-only";
  /** Only a grading string returned by the source; never inferred by the app. */
  hadithGrade?: string;
}

export interface ChatKnowledgeSourceMeta {
  title: string;
  sourceUrl: string;
  checkedAt: string;
}
