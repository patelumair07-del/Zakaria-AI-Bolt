import type { KnowledgeModule } from "../types";
import { VERIFIED_ZAKARIA_KNOWLEDGE } from "../../../../supabase/functions/_shared/zakaria-knowledge";

/** Source-reviewed official-site summaries; this does not imply mosque endorsement. */
export const zakariaModule = VERIFIED_ZAKARIA_KNOWLEDGE.filter(
  (document) => document !== undefined && document.category === "zakaria",
) as unknown as KnowledgeModule;
