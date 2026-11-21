/**
 * Bound a dependency operation even when its Promise never settles. A timed
 * out quota reservation must not be retried or treated as success: the
 * database could have applied it after the handler stopped waiting.
 * This bounds waiting, not remote execution or transaction cancellation.
 */
export async function withOperationDeadline<T>(
  operation: () => PromiseLike<T>,
  timeoutMs: number,
): Promise<T> {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120_000) {
    throw new Error("Invalid dependency deadline.");
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Dependency deadline exceeded.")), timeoutMs);
  });
  try {
    return await Promise.race([Promise.resolve().then(operation), timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** Aborting a response must not wait for the remote cancel callback. */
export function discardResponseBody(response: Response): void {
  try { void response.body?.cancel().catch(() => {}); } catch { /* best effort */ }
}

/**
 * A fetch that ignores its signal must still stop blocking the request.
 * If headers arrive after cancellation, discard that obsolete response body.
 * Caller owns the single deadline spanning headers and body consumption.
 */
export async function fetchUntilAborted(
  signal: AbortSignal,
  work: () => Promise<Response>,
): Promise<Response> {
  const abortError = () => new DOMException("Upstream request aborted.", "AbortError");
  if (signal.aborted) throw abortError();
  let onAbort: () => void = () => {};
  const cancelled = new Promise<never>((_resolve, reject) => {
    onAbort = () => reject(abortError());
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    const pending = Promise.resolve().then(async () => {
      if (signal.aborted) throw abortError();
      const response = await work();
      if (signal.aborted) {
        discardResponseBody(response);
        throw abortError();
      }
      return response;
    });
    const response = await Promise.race([pending, cancelled]);
    if (signal.aborted) {
      discardResponseBody(response);
      throw abortError();
    }
    return response;
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}
