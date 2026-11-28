/**
 * AI provider interface types.
 *
 * This defines the contract between the chat UI and any future server-side
 * AI provider. The chat hook depends only on this interface, so a real
 * provider can replace the demo provider without touching chat components.
 *
 * No API keys, secrets, or provider-specific configuration live here.
 * A real implementation would be server-side (e.g. a Supabase edge function)
 * and would hold credentials in environment variables — never in frontend
 * code or source control.
 */

import type { ChatMessage } from "../../features/chat/types";
import type { AiResponseMode } from "../../features/chat/response-modes";

export interface AiProviderRequest {
  /** The user's latest message text. */
  message: string;
  /** User-selected teaching style; presentation only, never changes safety policy. */
  responseMode?: AiResponseMode;
  /** Full conversation history for context (optional, may be truncated). */
  history?: ChatMessage[];
  /** Optional category hint to scope retrieval. */
  category?: string;
  /** Optional cancellation from the caller. */
  signal?: AbortSignal;
}

export interface AiProviderResponse {
  /** The assistant's reply text. */
  content: string;
  /** Whether this came from a live AI model or a demo/stub. */
  mode: "demo" | "live";
  /** Optional list of source references cited in the response. */
  sources?: Array<{
    title: string;
    reference?: string;
  }>;
  /** Optional Qur'an verse source metadata from a live lookup. */
  source?: {
    reference: string;
    translation: string;
    sourceUrl: string;
  };
}

export interface AiProvider {
  /** Unique identifier for the provider implementation. */
  readonly id: string;
  /** Human-readable name shown in logs or diagnostics. */
  readonly name: string;
  /** Whether this provider is connected to a live AI model. */
  readonly isLive: boolean;
  /** Send a request and receive a response. */
  generate(request: AiProviderRequest): Promise<AiProviderResponse>;
}
