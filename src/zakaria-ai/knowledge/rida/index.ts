import type { KnowledgeModule } from "../types";
import { VERIFIED_ZAKARIA_KNOWLEDGE } from "../../../../supabase/functions/_shared/zakaria-knowledge";

/** Source-linked Rida profiles, allowlisted official institution pages and directory records. */
export const ridaModule = VERIFIED_ZAKARIA_KNOWLEDGE.filter(
  (document) => document !== undefined && document.category === "rida",
) as unknown as KnowledgeModule;
