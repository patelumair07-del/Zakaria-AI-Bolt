/**
 * Groq chat-completions client — testable logic for building requests,
 * parsing responses, and handling errors when calling the Groq API.
 *
 * The edge function (supabase/functions/zakaria-ai-chat/index.ts) implements
 * the same logic patterns inline because Deno edge functions cannot import
 * from the Vite src/ directory. This module is the source of truth for the
 * logic, verified by tests, and the edge function mirrors it.
 *
 * Security:
 * - The API key is never included in request bodies, logs, or responses.
 * - User message content is never logged.
 * - Provider errors are mapped to generic user-facing messages.
 *
 * Groq API reference: https://console.groq.com/docs/api-reference
 * Endpoint: POST https://api.groq.com/openai/v1/chat/completions
 * Auth: Bearer token
 * Response: { choices: [{ message: { role, content } }] }
 */

export interface GroqChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GroqChatRequest {
  model: string;
  messages: GroqChatMessage[];
  temperature: number;
  max_tokens: number;
}

export interface GroqChatChoice {
  index: number;
  message: {
    role: string;
    content: string;
  };
  finish_reason: string;
}

export interface GroqChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: GroqChatChoice[];
}

export interface GroqConfig {
  apiKey: string;
  model: string;
  endpoint: string;
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
}

export const GROQ_DEFAULT_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
export const GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b";
export const GROQ_DEFAULT_MAX_TOKENS = 1024;
export const GROQ_DEFAULT_TEMPERATURE = 0.7;
export const GROQ_DEFAULT_TIMEOUT_MS = 30_000;

interface IncomingHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Builds the messages array for the Groq chat completions API.
 *
 * The system message contains the safety instructions. History messages
 * are truncated to the most recent N. The user's current message is appended last.
 * No knowledge context is injected — all knowledge modules are currently empty,
 * and the system instructions tell the model to acknowledge uncertainty rather
 * than fabricating.
 */
export function buildGroqMessages(
  message: string,
  history: IncomingHistoryMessage[],
  systemInstructions: string,
  maxHistoryMessages: number,
): GroqChatMessage[] {
  const truncatedHistory = history.slice(-maxHistoryMessages);
  const messages: GroqChatMessage[] = [
    { role: "system", content: systemInstructions },
  ];
  for (const msg of truncatedHistory) {
    messages.push({ role: msg.role, content: msg.content });
  }
  messages.push({ role: "user", content: message });
  return messages;
}

/**
 * Builds the full Groq chat completions request body.
 */
export function buildGroqRequest(
  message: string,
  history: IncomingHistoryMessage[],
  systemInstructions: string,
  config: Pick<GroqConfig, "model" | "maxTokens" | "temperature">,
  maxHistoryMessages: number,
): GroqChatRequest {
  return {
    model: config.model,
    messages: buildGroqMessages(message, history, systemInstructions, maxHistoryMessages),
    temperature: config.temperature,
    max_tokens: config.maxTokens,
  };
}

/**
 * Parses a Groq chat completion response and extracts the assistant's reply.
 * Throws if the response is missing expected fields or has no content.
 */
export function parseGroqResponse(json: unknown): string {
  if (typeof json !== "object" || json === null) {
    throw new GroqParseError("Invalid response structure.");
  }
  const response = json as Partial<GroqChatResponse>;
  if (!Array.isArray(response.choices) || response.choices.length === 0) {
    throw new GroqParseError("No choices in response.");
  }
  const choice = response.choices[0];
  if (
    !choice ||
    typeof choice.message !== "object" ||
    choice.message === null
  ) {
    throw new GroqParseError("No message in first choice.");
  }
  const content = choice.message.content;
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new GroqParseError("Empty or invalid content in response.");
  }
  return content;
}

export class GroqParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GroqParseError";
  }
}

export class GroqProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GroqProviderError";
  }
}

/**
 * Maps an HTTP status code from Groq to a generic, safe user-facing message.
 * Never exposes the raw provider error body.
 */
export function mapGroqErrorStatus(status: number): string {
  if (status === 429) {
    return "Too many requests. Please wait a moment and try again.";
  }
  if (status === 401 || status === 403) {
    return "The AI service encountered an authentication error. Please try again later.";
  }
  if (status >= 500) {
    return "The AI service encountered a server error. Please try again later.";
  }
  return "The AI service encountered an error. Please try again later.";
}

/**
 * Calls the Groq chat completions API and returns the assistant's reply.
 *
 * Uses fetch with an AbortController timeout. Never logs user content or the API key.
 * Maps all provider errors to generic messages.
 */
export async function callGroq(
  request: GroqChatRequest,
  config: Pick<GroqConfig, "apiKey" | "endpoint" | "timeoutMs">,
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  let response: Response;
  try {
    response = await fetchFn(config.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeout);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new GroqProviderError("The request timed out. Please try again.");
    }
    throw new GroqProviderError("Could not reach the AI service. Please check your connection and try again.");
  }

  clearTimeout(timeout);

  if (!response.ok) {
    throw new GroqProviderError(mapGroqErrorStatus(response.status));
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new GroqParseError("Received an invalid response from the AI service.");
  }

  return parseGroqResponse(json);
}
