/**
 * Chat types shared between the demo logic and the UI layer.
 */

export type ChatRole = "user" | "assistant";

export type ChatStatus = "demo" | "live" | "loading" | "error" | "cancelled" | "guarded";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  status: ChatStatus;
  timestamp: number;
  source?: ChatSourceMeta;
}

export interface ChatSourceMeta {
  reference: string;
  translation: string;
  sourceUrl: string;
}
