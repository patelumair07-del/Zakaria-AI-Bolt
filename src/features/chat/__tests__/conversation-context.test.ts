import { describe, expect, it } from "vitest";
import { buildLiveConversationContext } from "../conversation-context";
import type { ChatMessage } from "../types";

const msg = (role: "user" | "assistant", status: ChatMessage["status"], content: string): ChatMessage => ({
  id: role + "-" + content, role, status, content, timestamp: 1,
});

describe("buildLiveConversationContext", () => {
  it("includes user messages and live assistant replies only", () => {
    const result = buildLiveConversationContext([
      msg("user", "demo", "first question"),
      msg("assistant", "demo", "local demo answer"),
      msg("assistant", "live", "live answer"),
      msg("assistant", "error", "error text"),
      msg("assistant", "loading", ""),
      msg("user", "demo", "follow-up"),
    ]);
    expect(result.map(({ role, content }) => ({ role, content }))).toEqual([
      { role: "user", content: "first question" },
      { role: "assistant", content: "live answer" },
      { role: "user", content: "follow-up" },
    ]);
  });

  it("keeps only the most recent bounded messages", () => {
    const messages = Array.from({ length: 12 }, (_, i) => msg("user", "demo", "question " + i));
    expect(buildLiveConversationContext(messages, 4).map((item) => item.content)).toEqual([
      "question 8", "question 9", "question 10", "question 11",
    ]);
  });

  it("trims and bounds each message", () => {
    const result = buildLiveConversationContext([msg("user", "demo", "  " + "x".repeat(1500) + "  ")], 8, 100);
    expect(result[0].content).toHaveLength(100);
  });

  it("rejects invalid bounds and malformed input", () => {
    expect(buildLiveConversationContext(null as unknown as ChatMessage[])).toEqual([]);
    expect(buildLiveConversationContext([], 21)).toEqual([]);
    expect(buildLiveConversationContext([], 8, 2001)).toEqual([]);
  });

  it("does not mutate the source messages", () => {
    const source = [msg("user", "demo", " question ")];
    const before = JSON.stringify(source);
    buildLiveConversationContext(source);
    expect(JSON.stringify(source)).toBe(before);
  });
});
