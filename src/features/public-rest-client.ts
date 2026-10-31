import { readBoundedJsonResponse } from "../../supabase/functions/_shared/bounded-json-response.ts";
import { validateSupabaseBrowserConfig } from "./auth-client-security.ts";

/** Browser REST calls use exactly the same origin/key restrictions as authentication. */
export function publicRestConfig(rawUrl: unknown, rawKey: unknown, dev: boolean) {
  return validateSupabaseBrowserConfig(rawUrl, rawKey, dev);
}

/**
 * Prevent silent credential forwarding on redirects and bound BOTH fetching and
 * body consumption. The optional caller abort signal is propagated, and listeners
 * and timers are always removed. Never expose untrusted server error bodies.
 */
export async function boundedPublicRest<T>(
  endpoint: string,
  init: RequestInit,
  consume: (response: Response) => Promise<T>,
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 9_000;
  if (!Number.isFinite(timeoutMs) || timeoutMs < 100 || timeoutMs > 30_000) {
    throw new Error("Invalid request deadline.");
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (options.signal?.aborted) controller.abort();
  else options.signal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(endpoint, {
      ...init,
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
      signal: controller.signal,
    });
    return await consume(response);
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
  }
}

/**
 * Maximum response size is set at each call site: a profile is small while a
 * user-controlled conversation archive may contain thousands of messages.
 * This reader runs inside the request's active timeout; never call .json()
 * directly on an untrusted response body.
 */
export function readPublicRestJson(response: Response, maxBytes: number): Promise<unknown> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1024 || maxBytes > 16 * 1024 * 1024) {
    throw new Error("Invalid public REST response size limit.");
  }
  return readBoundedJsonResponse(response, maxBytes);
}
