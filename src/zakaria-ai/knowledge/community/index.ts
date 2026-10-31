import type { KnowledgeModule } from "../types";
import { VERIFIED_ZAKARIA_KNOWLEDGE } from "../../../../supabase/functions/_shared/zakaria-knowledge";

/** Source-reviewed community/outreach summaries from official Zakaria pages. */
export const communityModule = VERIFIED_ZAKARIA_KNOWLEDGE.filter(
  (document) => document !== undefined && document.category === "community",
) as unknown as KnowledgeModule;
