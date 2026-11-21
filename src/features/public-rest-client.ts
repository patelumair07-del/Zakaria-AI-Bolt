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
  // A stale account request must not reach fetch, even if a mock or custom
  // transport fails to implement AbortSignal cancellation correctly.
  const aborted = () => new DOMException("Aborted request.", "AbortError");
  if (options.signal?.aborted) throw aborted();

  const controller = new AbortController();
  let rejectOnAbort: (reason: DOMException) => void = () => {};
  const abortPromise = new Promise<never>((_resolve, reject) => {
    rejectOnAbort = reject;
  });
  const abortWith = (reason: DOMException) => {
    controller.abort();
    rejectOnAbort(reason);
  };
  const onAbort = () => abortWith(aborted());
  options.signal?.addEventListener("abort", onAbort, { once: true });
  // The caller could abort between the initial check and listener creation.
  if (options.signal?.aborted) onAbort();
  const timer = setTimeout(
    () => abortWith(new DOMException("Timed out.", "AbortError")),
    timeoutMs,
  );
  try {
    // Race against our own abort promise. This also caps response body parsing
    // if the fetch implementation ignores cancellation during read or JSON
    // decoding. Its eventual result cannot be returned after an abort.
    const work = (async () => {
      if (controller.signal.aborted) throw aborted();
      const response = await fetch(endpoint, {
        ...init,
        cache: "no-store",
        redirect: "error",
        credentials: "omit",
        signal: controller.signal,
      });
      if (controller.signal.aborted) throw aborted();
      const value = await consume(response);
      if (controller.signal.aborted) throw aborted();
      return value;
    })();
    const result = await Promise.race([work, abortPromise]);
    if (controller.signal.aborted) throw aborted();
    return result;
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
