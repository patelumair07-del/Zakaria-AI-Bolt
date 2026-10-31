import type { ChatMessage } from "./types";

/** Ignore results from requests invalidated by clearing or replacing a chat. */
export function isCurrentRequest(requestGeneration: number, currentGeneration: number): boolean {
  return requestGeneration === currentGeneration;
}

/**
 * Build provider history without transient/error messages. During a retry, the
 * last user message is sent separately as `message`, so remove it from history.
 */
export function buildProviderHistory(messages: ChatMessage[], retrying: boolean): ChatMessage[] {
  const history = messages.filter((message) => message.status !== "error" && message.status !== "loading");
  if (retrying && history.length > 0 && history[history.length - 1].role === "user") {
    return history.slice(0, -1);
  }
  return history;
}

/**
 * Chat continuity is explicitly opt-in for this page session. Even when the
 * browser displays old turns, none are selected for classification context or
 * server transport unless the person enables the history option. This helper
 * is used at BOTH call sites, so the privacy toggle has one meaning.
 * Further filtering of recognised private turns happens in the live provider.
 */
export function selectSharedChatHistory(messages: ChatMessage[], retrying: boolean, includeHistory: boolean): ChatMessage[] {
  return includeHistory === true ? buildProviderHistory(messages, retrying) : [];
}
