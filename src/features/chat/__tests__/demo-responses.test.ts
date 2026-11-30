import { describe, expect, it } from "vitest";
import {
  createCancelledMessage,
  createLoadingMessage,
  createUserMessage,
} from "../demo-responses";

describe("chat message factories", () => {
  it("creates an explicit cancelled assistant message", () => {
    const message = createCancelledMessage();

    expect(message.role).toBe("assistant");
    expect(message.status).toBe("cancelled");
    expect(message.content).toContain("Response stopped");
    expect(message.content).toContain("question remains in this chat");
    expect(message.timestamp).toEqual(expect.any(Number));
    expect(message.id).toBeTruthy();
  });

  it("generates a distinct ID for each cancelled message", () => {
    expect(createCancelledMessage().id).not.toBe(createCancelledMessage().id);
  });

  it("does not change existing loading or user message states", () => {
    expect(createLoadingMessage().status).toBe("loading");

    const userMessage = createUserMessage("Test question");
    expect(userMessage.role).toBe("user");
    expect(userMessage.content).toBe("Test question");
    expect(userMessage.status).toBe("demo");
  });
});
