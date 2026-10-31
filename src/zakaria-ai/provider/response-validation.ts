import type { AiProviderResponse } from "./types";
import { parseChatSourceMeta } from "../../features/chat/source-validation.ts";

const MAX_RESPONSE_CHARS = 20_000;

interface ParsedEdgeResponse {
  content: string;
  mode: "live" | "not-configured" | "scope-blocked" | "safeguarding-review" | "scholar-escalation" | "source-unavailable" | "privacy-blocked";
  source?: NonNullable<AiProviderResponse["source"]>;
  citationSafetyFallback?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validate the untrusted JSON shape returned by the Supabase Edge Function. */
export function parseEdgeFunctionResponse(value: unknown): ParsedEdgeResponse | null {
  if (!isRecord(value)) return null;
  if (value.mode !== "live" && value.mode !== "not-configured" && value.mode !== "scope-blocked" && value.mode !== "safeguarding-review" && value.mode !== "scholar-escalation" && value.mode !== "source-unavailable" && value.mode !== "privacy-blocked") return null;
  if (typeof value.content !== "string" || value.content.trim().length === 0 || value.content.length > MAX_RESPONSE_CHARS) return null;

  const source = parseChatSourceMeta(value.source);
  return {
    content: value.content,
    mode: value.mode,
    ...(source && value.citationSafetyFallback !== true ? { source } : {}),
    ...(value.citationSafetyFallback === true ? { citationSafetyFallback: true } : {}),
  };
}
