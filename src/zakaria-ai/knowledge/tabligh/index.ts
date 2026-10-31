import type { KnowledgeModule } from "../types";
import { VERIFIED_ZAKARIA_KNOWLEDGE } from "../../../../supabase/functions/_shared/zakaria-knowledge";

/**
 * Source-linked educational material about da'wah and responsible sharing of
 * Islamic knowledge, plus a separate official-source record for local enquiries.
 * General guidance is not a claim that a particular local Tabligh programme is
 * currently running, nor is it a substitute for qualified scholarly advice.
 */
export const tablighModule = VERIFIED_ZAKARIA_KNOWLEDGE.filter(
  (document) => document !== undefined && document.category === "tabligh",
) as unknown as KnowledgeModule;
