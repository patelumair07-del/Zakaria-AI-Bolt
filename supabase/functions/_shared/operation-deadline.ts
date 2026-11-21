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
