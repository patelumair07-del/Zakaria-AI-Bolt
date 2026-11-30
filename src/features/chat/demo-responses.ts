import type { ChatMessage } from "./types";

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
  source?: { reference: string; translation: string; sourceUrl: string },
): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content,
    status: mode,
    timestamp: Date.now(),
    ...(source ? { source } : {}),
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

export function createErrorMessage(error: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: error,
    status: "error",
    timestamp: Date.now(),
  };
}

export function createCancelledMessage(): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: "Response stopped. Your question remains in this chat; send it again whenever you are ready.",
    status: "cancelled",
    timestamp: Date.now(),
  };
}

export function createGuardedMessage(message: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: message,
    status: "guarded",
    timestamp: Date.now(),
  };
}
