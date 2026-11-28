import type { ChatMessage } from "./types";

/**
 * Build a deliberately small, user-opted-in context window for a live request.
 * Local/demo assistant replies, loading messages and errors are never forwarded.
 * User messages are included because the user explicitly enabled this feature.
 */
export function buildLiveConversationContext(
  messages: readonly ChatMessage[],
  maxMessages = 8,
  maxCharactersPerMessage = 1200,
): Array<{ role: "user" | "assistant"; content: string }> {
  if (!Array.isArray(messages) || !Number.isInteger(maxMessages) || maxMessages < 1 || maxMessages > 20 ||
      !Number.isInteger(maxCharactersPerMessage) || maxCharactersPerMessage < 1 || maxCharactersPerMessage > 2000) {
    return [];
  }

  return messages
    .filter((message) =>
      message && typeof message === "object" &&
      typeof message.content === "string" && message.content.trim().length > 0 &&
      (message.role === "user" || (message.role === "assistant" && message.status === "live")),
    )
    .slice(-maxMessages)
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, maxCharactersPerMessage),
    }));
}
