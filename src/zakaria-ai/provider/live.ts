/**
 * Live AI provider — calls the Supabase edge function.
 *
 * This provider talks to the secure server-side boundary (the
 * zakaria-ai-chat edge function). API keys live only in the edge function's
 * environment secrets — this frontend code never touches them.
 *
 * If the edge function reports that no provider is configured, this provider
 * throws a special error so the chat hook can fall back to demo mode
 * gracefully.
 */

import type { AiProvider, AiProviderRequest, AiProviderResponse } from "./types";
import type { ChatMessage } from "../../features/chat/types";

const EDGE_FUNCTION_PATH = "/functions/v1/zakaria-ai-chat";
const REQUEST_TIMEOUT_MS = 35_000;

interface EdgeFunctionResponse {
  content: string;
  mode: "live" | "not-configured";
  error?: string;
  source?: {
    reference: string;
    translation: string;
    sourceUrl: string;
  };
}

export class ProviderNotConfiguredError extends Error {
  constructor() {
    super("AI provider is not configured.");
    this.name = "ProviderNotConfiguredError";
  }
}

export class ProviderUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderUnavailableError";
  }
}

function getEdgeFunctionUrl(): string {
  const url = import.meta.env.VITE_SUPABASE_URL;
  if (!url) throw new Error("Supabase URL is not available.");
  return `${url}${EDGE_FUNCTION_PATH}`;
}

function getAuthHeaders(): Record<string, string> {
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!anonKey) throw new Error("Supabase anon key is not available.");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${anonKey}`,
  };
}

function truncateHistory(history: ChatMessage[], maxMessages: number): ChatMessage[] {
  return history.slice(-maxMessages);
}

export const liveProvider: AiProvider = {
  id: "live",
  name: "Live AI Provider",
  isLive: true,

  async generate(request: AiProviderRequest): Promise<AiProviderResponse> {
    const url = getEdgeFunctionUrl();
    const headers = getAuthHeaders();
    const truncatedHistory = truncateHistory(request.history ?? [], 20);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: request.message,
          history: truncatedHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timeout);
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new ProviderUnavailableError("The request timed out. Please try again.");
      }
      throw new ProviderUnavailableError("Could not reach the AI service. Please check your connection and try again.");
    }

    clearTimeout(timeout);

    if (!response.ok) {
      // Never expose raw error details to the user — return a generic message.
      if (response.status === 429) {
        throw new ProviderUnavailableError("Too many requests. Please wait a moment and try again.");
      }
      if (response.status === 504) {
        throw new ProviderUnavailableError("The request timed out. Please try again.");
      }
      throw new ProviderUnavailableError("The AI service encountered an error. Please try again later.");
    }

    let data: EdgeFunctionResponse;
    try {
      data = await response.json();
    } catch {
      throw new ProviderUnavailableError("Received an invalid response from the AI service.");
    }

    if (data.mode === "not-configured") {
      throw new ProviderNotConfiguredError();
    }
    if (data.mode !== "live" || typeof data.content !== "string" ||
        !data.content.trim() || data.content.length > 12000) {
      throw new ProviderUnavailableError("The AI service returned an invalid answer. No live answer was accepted.");
    }

    return {
      content: data.content,
      mode: "live",
      ...(data.source ? { source: data.source } : {}),
    };
  },
};
