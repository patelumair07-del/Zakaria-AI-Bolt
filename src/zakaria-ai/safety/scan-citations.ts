/**
 * Public source entry point for the canonical citation safety implementation.
 * The implementation lives in Supabase shared code so the Edge Function and
 * frontend tests import exactly the same scanner and fallback behavior.
 */
export {
  findQuranReferences,
  findInvalidQuranReferences,
  findHadithCollectionMentions,
  findHadithGradeClaims,
  findHadithReferenceMentions,
  findHadithAttributionClaims,
  scanCitations,
  buildSafetyNotice,
  buildCitationFallbackResponse,
} from "../../../supabase/functions/_shared/citation-safety.ts";
export type { QuranRef, CitationFinding, ScanResult } from "../../../supabase/functions/_shared/citation-safety.ts";
