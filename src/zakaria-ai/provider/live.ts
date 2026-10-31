/**
 * Live AI provider — calls the Supabase edge function.
 *
 * This provider talks to the secure server-side boundary (the
 * zakaria-ai-chat edge function). API keys live only in the edge function's
 * environment secrets — this frontend code never touches them.
 *
 * If the edge function reports that no provider is configured, this provider
 * throws a special error so the chat hook can show a production error;
 * scripted demo fallback is enabled only in local development.
 */

import type { AiProvider, AiProviderRequest, AiProviderResponse } from "./types";
import { prepareChatHistoryForTransport } from "../../features/chat/transport-history.ts";
import { parseEdgeFunctionResponse } from "./response-validation.ts";
import { publicRestConfig } from "../../features/public-rest-client.ts";
import { resolveChatGateway } from "./chat-gateway.ts";
import { createAbortDeadline } from "../../features/chat/abort-deadline.ts";
import { findChatPrivacyFlags, CHAT_PRIVACY_BLOCK_REPLY } from "../../../supabase/functions/_shared/chat-privacy-guard.ts";

const REQUEST_TIMEOUT_MS = 35_000;
const MAX_EDGE_BODY_BYTES = 96 * 1024;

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

/** Resolve the exact same HTTPS/public-key restrictions as account REST calls. */
function getEdgeConnection(rawUrl: unknown, rawKey: unknown, dev: boolean, gatewayMode: unknown): { url: string; headers: Record<string, string> } {
  try {
    const { url, key } = publicRestConfig(
      rawUrl,
      rawKey,
      dev,
    );
    const gateway = resolveChatGateway(url, key, gatewayMode);
    return {
      url: `${url}${gateway.path}`,
      headers: { "Content-Type": "application/json", ...gateway.headers },
    };
  } catch {
    throw new ProviderNotConfiguredError();
  }
}

async function readBoundedJson(response: Response, signal: AbortSignal): Promise<unknown> {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > MAX_EDGE_BODY_BYTES) {
    void response.body?.cancel().catch(() => undefined);
    throw new Error("Response body too large");
  }
  if (!response.body) throw new Error("Response body is missing");

  const reader = response.body.getReader();
  // A response may have delivered headers while its body stalls. Cancel the
  // reader explicitly so the deadline also covers adapters/streams that do
  // not propagate the fetch signal into response.body.
  const onAbort = () => { void reader.cancel().catch(() => undefined); };
  signal.addEventListener("abort", onAbort, { once: true });
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      if (signal.aborted) throw new DOMException("Request cancelled", "AbortError");
      const { done, value } = await reader.read();
      if (signal.aborted) throw new DOMException("Request cancelled", "AbortError");
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_EDGE_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new Error("Response body too large");
      }
      chunks.push(value);
    }
  } finally {
    if (signal.aborted) onAbort();
    signal.removeEventListener("abort", onAbort);
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(body)) as unknown;
}

/** Separately injectable configuration allows real mocked fetch tests without Vite. */
export async function generateLiveWithConfig(
  request: AiProviderRequest,
  rawUrl: unknown,
  rawKey: unknown,
  dev: boolean,
  gatewayMode: unknown = "public",
): Promise<AiProviderResponse> {
    // This gate is independent of the Chat UI and hook. A caller invoking
    // the provider directly must not serialize recognised private input.
    // It runs before resolving environment settings or starting network work.
    if (findChatPrivacyFlags(request.message).length > 0) {
      return { content: CHAT_PRIVACY_BLOCK_REPLY, mode: "demo" };
    }
    const { url, headers } = getEdgeConnection(rawUrl, rawKey, dev, gatewayMode);
    // Private details from saved/imported prior turns must not leave the
    // browser again just because someone asked another Deen question.
    const safeHistory = prepareChatHistoryForTransport(request.history ?? []);

    const deadline = createAbortDeadline(request.signal, REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: request.message,
          history: safeHistory,
          ...(request.category ? { audienceCategory: request.category } : {}),
          ...(request.answerMode ? { answerMode: request.answerMode } : {}),
        }),
        signal: deadline.signal,
        redirect: "error",
        credentials: "omit",
        cache: "no-store",
      });
    } catch (err) {
      deadline.cleanup();
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new ProviderUnavailableError("The request timed out. Please try again.");
      }
      throw new ProviderUnavailableError("Could not reach the AI service. Please check your connection and try again.");
    }

    if (!response.ok) {
      // Error payloads are deliberately ignored; release their stream too.
      void response.body?.cancel().catch(() => undefined);
      deadline.cleanup();
      // Never expose raw error details to the user — return a generic message.
      if (response.status === 429) {
        throw new ProviderUnavailableError("Too many requests. Please wait a moment and try again.");
      }
      if (response.status === 504) {
        throw new ProviderUnavailableError("The request timed out. Please try again.");
      }
      if (response.status === 424) {
        throw new ProviderUnavailableError("I couldn’t retrieve that Qur’an verse from the configured source just now, so I won’t guess or quote it from memory. Please try again shortly.");
      }
      throw new ProviderUnavailableError("The AI service encountered an error. Please try again later.");
    }

    let rawData: unknown;
    try {
      // Keep the timeout active while consuming the body, and cap bytes before JSON parsing.
      rawData = await readBoundedJson(response, deadline.signal);
    } catch {
      if (deadline.signal.aborted) {
        throw new ProviderUnavailableError("The request timed out. Please try again.");
      }
      throw new ProviderUnavailableError("Received an invalid response from the AI service.");
    } finally {
      deadline.cleanup();
    }

    const data = parseEdgeFunctionResponse(rawData);
    if (!data) {
      throw new ProviderUnavailableError("Received an invalid response from the AI service.");
    }

    if (data.mode === "not-configured") {
      throw new ProviderNotConfiguredError();
    }

    // These server-side responses are fixed, not generated answers. Keep them
    // visible without mislabelling them as live model output.
    if (data.mode === "scope-blocked" || data.mode === "safeguarding-review" || data.mode === "scholar-escalation" || data.mode === "source-unavailable" || data.mode === "privacy-blocked") {
      return { content: data.content, mode: "demo" };
    }

    return {
      content: data.content,
      mode: "live",
      ...(data.source ? { source: data.source } : {}),
      ...(data.citationSafetyFallback === true ? { citationSafetyFallback: true } : {}),
    };
}

export const liveProvider: AiProvider = {
  id: "live",
  name: "Live AI Provider",
  isLive: true,
  generate(request: AiProviderRequest): Promise<AiProviderResponse> {
    return generateLiveWithConfig(
      request,
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
      import.meta.env.DEV === true,
      import.meta.env.VITE_ZAKARIA_CHAT_GATEWAY,
    );
  },
};

