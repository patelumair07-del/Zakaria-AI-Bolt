import type { ChatMessage } from "./types";

/** Formats an assistant answer and only includes a citation URL after the UI safety check. */
export function formatChatMessageForCopy(
  message: Pick<ChatMessage, "content" | "source">,
  safeSourceUrl?: string | null,
): string {
  const content = message.content.trim();
  if (!content) return "";
  if (!message.source) return content;
  const source = message.source;
  const details = ["Reference: " + source.reference, source.translation + " translation"];
  if (safeSourceUrl) details.push(safeSourceUrl);
  return [content, "", ...details].join("\n");
}
