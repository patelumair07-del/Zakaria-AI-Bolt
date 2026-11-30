import type { ChatMessage } from "./types";

/** Formats an assistant answer for copying without dropping its displayed source details. */
export function formatChatMessageForCopy(message: Pick<ChatMessage, "content" | "source">): string {
  const content = message.content.trim();
  if (!content) return "";
  if (!message.source) return content;
  const source = message.source;
  return [content, "", "Reference: " + source.reference, source.translation + " translation", source.sourceUrl].join("\n");
}
