import type { ChatMessage, ChatSourceMeta } from "./types";

/**
 * Chat message factory functions.
 *
 * The response generation logic now lives in the AI provider layer
 * (see src/zakaria-ai/provider/). These factories remain here to keep
 * the chat hook and UI coupled only to ChatMessage shapes.
 */

export function createUserMessage(content: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "user",
    content,
    status: "demo",
    timestamp: Date.now(),
  };
}

export function createAssistantMessage(
  content: string,
  mode: "demo" | "live" = "demo",
  source?: ChatSourceMeta,
  citationSafetyFallback = false,
): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content,
    status: mode,
    timestamp: Date.now(),
    ...(source ? { source } : {}),
    ...(citationSafetyFallback ? { citationSafetyFallback: true } : {}),
  };
}

export function createLoadingMessage(): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: "",
    status: "loading",
    timestamp: Date.now(),
  };
}

export function createErrorMessage(error: string, retryable = true): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: error,
    status: "error",
    timestamp: Date.now(),
    retryable,
  };
}
