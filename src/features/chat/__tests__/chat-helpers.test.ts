import { describe, expect, it } from "vitest";
import { buildProviderHistory, isCurrentRequest } from "../chat-helpers";
import { MAX_CHAT_MESSAGE_LENGTH, validateChatMessage } from "../limits";
import type { ChatMessage } from "../types";

function message(id: string, role: ChatMessage["role"], status: ChatMessage["status"]): ChatMessage {
  return { id, role, status, content: id, timestamp: 1 };
}

describe("chat request guards", () => {
  it("accepts only the current request generation", () => {
    expect(isCurrentRequest(4, 4)).toBe(true);
    expect(isCurrentRequest(3, 4)).toBe(false);
  });

  it("removes transient and failed messages from provider history", () => {
    const history = [
      message("old-user", "user", "demo"),
      message("old-answer", "assistant", "live"),
      message("pending", "assistant", "loading"),
      message("failure", "assistant", "error"),
    ];
    expect(buildProviderHistory(history, false).map((item) => item.id)).toEqual([
      "old-user", "old-answer",
    ]);
  });

  it("does not send the retried user message twice", () => {
    const history = [
      message("old-user", "user", "demo"),
      message("old-answer", "assistant", "live"),
      message("retry-user", "user", "demo"),
      message("failure", "assistant", "error"),
    ];
    expect(buildProviderHistory(history, true).map((item) => item.id)).toEqual([
      "old-user", "old-answer",
    ]);
  });
});


describe("chat message limits", () => {
  it("matches the edge function's 2,000-character message limit", () => {
    expect(MAX_CHAT_MESSAGE_LENGTH).toBe(2000);
    expect(validateChatMessage("x".repeat(MAX_CHAT_MESSAGE_LENGTH))).toBeNull();
    expect(validateChatMessage("x".repeat(MAX_CHAT_MESSAGE_LENGTH + 1))).toContain("2000 characters or fewer");
    expect(validateChatMessage("   ")).toBe("Please enter a question before sending.");
  });
});
