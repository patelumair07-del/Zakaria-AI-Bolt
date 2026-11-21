/**
 * Browser-side allowlist before serialising optional conversation history.
 * The Edge Function independently checks roles and 2,000-character limits.
 * Do not truncate a turn's text: silently removing context could change meaning.
 * This protection is best-effort and does not replace the server's checks.
 */
import type { ChatMessage } from "./types";
import { findChatPrivacyFlags } from "../../../supabase/functions/_shared/chat-privacy-guard.ts";
import { parseChatSourceMeta } from "./source-validation.ts";

export const CHAT_HISTORY_TRANSPORT_LIMIT = 20;
export const CHAT_HISTORY_TURN_LIMIT = 2_000;
export const LOADED_TRANSCRIPT_TURN_LIMIT = 100;
export const LOADED_ASSISTANT_LENGTH_LIMIT = 20_000;

export type WireChatTurn = { role: "user" | "assistant"; content: string };

function validRole(value: unknown): value is WireChatTurn["role"] {
  return value === "user" || value === "assistant";
}

/** Take only the latest 20 *candidate* turns, then omit malformed/private ones. */
export function prepareChatHistoryForTransport(history: unknown): WireChatTurn[] {
  if (!Array.isArray(history)) return [];
  const result: WireChatTurn[] = [];
  for (const candidate of history.slice(-CHAT_HISTORY_TRANSPORT_LIMIT)) {
    if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const item = candidate as Record<string, unknown>;
    if (!validRole(item.role) || typeof item.content !== "string") continue;
    if (item.status !== undefined && item.status !== "demo" && item.status !== "live") continue;
    if (!item.content.trim() || item.content.length > CHAT_HISTORY_TURN_LIMIT) continue;
    if (findChatPrivacyFlags(item.content).length !== 0) continue;
    // Drop every unknown property (e.g. account IDs, source URLs, debug fields).
    result.push({ role: item.role, content: item.content });
  }
  return result;
}

/**
 * Reconstruct the ONLY supported display fields when opening a saved or
 * imported conversation. Archive data is not trusted simply because the
 * account REST layer parsed it once: alternate callers and future storage
 * adapters can pass arbitrary objects to replaceConversation().
 *
 * Invalid source metadata is dropped, never upgraded to verified evidence.
 * Kept messages remain visible in order and retain their original IDs.
 */
export function prepareLoadedChatMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  const cleaned: ChatMessage[] = [];
  for (const candidate of value.slice(-LOADED_TRANSCRIPT_TURN_LIMIT)) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const item = candidate as Record<string, unknown>;
    if (!validRole(item.role) ||
        (item.status !== "demo" && item.status !== "live") ||
        typeof item.id !== "string" || item.id.length < 1 || item.id.length > 120 ||
        typeof item.timestamp !== "number" || !Number.isFinite(item.timestamp) ||
        typeof item.content !== "string" || !item.content.trim() ||
        item.content.length > (item.role === "user" ? CHAT_HISTORY_TURN_LIMIT : LOADED_ASSISTANT_LENGTH_LIMIT)) {
      continue;
    }
    // Demo/fixed safety and scope replies are not retrieval evidence.
    const source = item.role === "assistant" && item.status === "live"
      ? parseChatSourceMeta(item.source) : undefined;
    const citationSafetyFallback = item.role === "assistant" && item.citationSafetyFallback === true;
    cleaned.push({
      id: item.id,
      role: item.role,
      content: item.content,
      status: item.status,
      timestamp: item.timestamp,
      ...(source && !citationSafetyFallback ? { source } : {}),
      ...(citationSafetyFallback ? { citationSafetyFallback: true } : {}),
    });
  }
  return cleaned;
}
