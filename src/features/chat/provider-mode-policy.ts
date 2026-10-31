/**
 * Release-safety policy for an unavailable live AI provider.
 * Scripted answers can be mistaken for reviewed religious guidance, so a
 * production build must show a visible error when the model isn't configured.
 * Fixed local safeguarding and scope replies are separate from this policy.
 */
import type { AiProviderResponse } from "../../zakaria-ai/provider/types";
import { ProviderNotConfiguredError, ProviderUnavailableError } from "../../zakaria-ai/provider/live.ts";

export function mayUseScriptedDemoFallback(isDevelopment: unknown): boolean {
  return isDevelopment === true;
}

export const LIVE_PROVIDER_CONFIGURATION_ERROR =
  "Live Zakaria AI is currently unavailable because its AI provider is not configured. No AI answer was generated. Please try again later.";

/** Injectable actions make the actual production fallback branch testable offline. */
export async function generateWithSafeDemoFallback(
  liveAction: () => Promise<AiProviderResponse>,
  demoAction: () => Promise<AiProviderResponse>,
  isDevelopment: unknown,
  signal?: AbortSignal,
): Promise<AiProviderResponse> {
  try {
    return await liveAction();
  } catch (error) {
    if (!(error instanceof ProviderNotConfiguredError)) throw error;
    if (signal?.aborted) throw new DOMException("This request was cancelled.", "AbortError");
    if (!mayUseScriptedDemoFallback(isDevelopment)) {
      throw new ProviderUnavailableError(LIVE_PROVIDER_CONFIGURATION_ERROR);
    }
    const result = await demoAction();
    return {
      ...result,
      mode: "demo",
      content: `Live AI is offline because the provider is not configured.\n\n${result.content}`,
    };
  }
}
