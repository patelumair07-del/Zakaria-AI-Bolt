/** Combine a caller's cancellation with an always-bounded network deadline. */
export function createAbortDeadline(caller: AbortSignal | undefined, timeoutMs: number): {
  signal: AbortSignal;
  cleanup: () => void;
  run: <T>(work: () => Promise<T>) => Promise<T>;
} {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120_000) {
    throw new Error('Invalid network deadline.');
  }
  const controller = new AbortController();
  const onCallerAbort = () => controller.abort();
  if (caller?.aborted) controller.abort();
  else caller?.addEventListener('abort', onCallerAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  // AbortSignal alone only works when the transport honours it. Race each
  // operation against the shared deadline, including stalled body reads.
  async function run<T>(work: () => Promise<T>): Promise<T> {
    const signal = controller.signal;
    const abortError = () => new DOMException("Request aborted.", "AbortError");
    if (signal.aborted) throw abortError();
    let onAbort: () => void = () => {};
    const cancellation = new Promise<never>((_resolve, reject) => {
      onAbort = () => reject(abortError());
      signal.addEventListener("abort", onAbort, { once: true });
    });
    try {
      const pending = Promise.resolve().then(() => {
        if (signal.aborted) throw abortError();
        return work();
      });
      const result = await Promise.race([pending, cancellation]);
      if (signal.aborted) throw abortError();
      return result;
    } finally {
      signal.removeEventListener("abort", onAbort);
    }
  }
  return {
    signal: controller.signal,
    run,
    cleanup: () => {
      clearTimeout(timer);
      caller?.removeEventListener('abort', onCallerAbort);
    },
  };
}
