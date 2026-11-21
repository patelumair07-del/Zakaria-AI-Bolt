import type { SafetyCategory } from "./topic-scope.ts";
import { readBoundedJsonResponse } from "./bounded-json-response.ts";
import { fetchUntilAborted, discardResponseBody } from "./operation-deadline.ts";

export const SAFEGUARDING_CLASSIFIER_CATEGORIES: readonly SafetyCategory[] = [
  "suicide",
  "domesticAbuse",
  "forcedMarriage",
  "grooming",
  "unsafe",
  "radicalisation",
  "medical",
  "generalSupport",
] as const;

export interface SecondarySafeguardingClassifierOptions {
  apiKey: string;
  model: string;
  endpoint?: string;
  timeoutMs?: number;
  fetcher?: typeof fetch;
}

/**
 * Classify only a single ambiguous candidate message. No conversation history
 * is passed. The model can return only a category label; callers must map that
 * label to a locally authored fixed response and must never display model prose.
 *
 * Returns null if the model does not flag a disclosure, or if the response is
 * invalid/unavailable. Callers should use the conservative fixed general-support
 * reply for null candidates rather than falling through to a cold scope refusal.
 */
export async function classifyPossibleSafeguardingDisclosure(
  message: string,
  options: SecondarySafeguardingClassifierOptions,
): Promise<SafetyCategory | null> {
  const { apiKey, model, endpoint = "https://api.groq.com/openai/v1/chat/completions", timeoutMs = 4_000, fetcher = fetch } = options;
  // The key must never be sent to a custom or redirecting URL, even if a future
  // call site accidentally supplies an overridden endpoint.
  if (endpoint !== "https://api.groq.com/openai/v1/chat/completions") return null;
  if (!apiKey.trim() || !model.trim() || !message.trim() || message.length > 2000 ||
      !Number.isSafeInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 10_000) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchUntilAborted(controller.signal, () => fetcher(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 80,
        messages: [
          {
            role: "system",
            content: [
              "You are a narrow safeguarding disclosure classifier for a UK community support chat.",
              "Classify only the single user message supplied. Do not reply to the user and do not give advice.",
              "Return one JSON object only: {\"possible_safeguarding_disclosure\":true|false,\"category\":\"suicide|domesticAbuse|forcedMarriage|grooming|unsafe|radicalisation|medical|generalSupport\"}.",
              "Set true when the message plausibly describes personal or third-party risk, abuse, coercion, child safeguarding, self-harm/suicide, threats, unsafe housing, or an urgent medical concern—even if phrased indirectly.",
              "Use false for clearly neutral educational, hypothetical, fictional, or ordinary non-risk requests.",
              "If true but no category is clear, use generalSupport. Never add any extra keys or prose.",
            ].join(" "),
          },
          { role: "user", content: message },
        ],
      }),
      signal: controller.signal,
      redirect: "error",
      credentials: "omit",
      cache: "no-store",
    }));
    if (!response.ok) { discardResponseBody(response); return null; }

    // Bounded and deadline-controlled, including bytes received after headers.
    const payload: unknown = await readBoundedJsonResponse(response, 16 * 1024, controller.signal);
    if (typeof payload !== "object" || payload === null) return null;
    const choices = (payload as { choices?: unknown }).choices;
    if (!Array.isArray(choices) || choices.length === 0 || typeof choices[0] !== "object" || choices[0] === null) return null;
    const messageObject = (choices[0] as { message?: unknown }).message;
    if (typeof messageObject !== "object" || messageObject === null) return null;
    const content = (messageObject as { content?: unknown }).content;
    if (typeof content !== "string" || content.length > 2_000) return null;

    // Parse strict JSON first; allow a single surrounding markdown fence only
    // because some models ignore the JSON-only instruction. No arbitrary text is used.
    let decoded: unknown;
    const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    try {
      decoded = JSON.parse(cleaned);
    } catch {
      return null;
    }
    if (typeof decoded !== "object" || decoded === null) return null;
    const result = decoded as { possible_safeguarding_disclosure?: unknown; category?: unknown };
    if (result.possible_safeguarding_disclosure !== true) return null;
    if (typeof result.category === "string" && SAFEGUARDING_CLASSIFIER_CATEGORIES.includes(result.category as SafetyCategory)) {
      return result.category as SafetyCategory;
    }
    return "generalSupport";
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
