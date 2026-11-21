/**
 * Read a provider JSON response without allowing an unbounded response body.
 * The caller owns the AbortController and must keep its deadline active
 * throughout this function, not just during the initial fetch().
 */
export async function readBoundedJsonResponse(
  response: Response,
  maxBytes = 128 * 1024,
  signal?: AbortSignal,
): Promise<unknown> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new Error('Invalid response byte limit');
  }

  const declared = response.headers.get('content-length');
  if (declared !== null) {
    const trimmed = declared.trim();
    if (!/^\d+$/.test(trimmed) || !Number.isSafeInteger(Number(trimmed)) || Number(trimmed) > maxBytes) {
      throw new Error('Provider response exceeds allowed size');
    }
  }

  // A Response without a body represents a failed/invalid provider reply.
  if (!response.body) throw new Error('Provider response is empty');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let received = 0;
  let text = '';
  let cancellationStarted = false;
  const cancelReader = () => {
    if (cancellationStarted) return;
    cancellationStarted = true;
    // Do not await an uncooperative upstream cancellation callback.
    try { void reader.cancel().catch(() => {}); } catch { /* ignored */ }
  };
  const assertActive = () => {
    if (signal?.aborted) throw new DOMException('Response read aborted.', 'AbortError');
  };
  signal?.addEventListener('abort', cancelReader, { once: true });
  try {
    assertActive();
    while (true) {
      const chunk = await reader.read();
      // Cancel resolves pending reads as done; never parse a partial body.
      assertActive();
      if (chunk.done) break;
      received += chunk.value.byteLength;
      if (received > maxBytes) throw new Error('Provider response exceeds allowed size');
      text += decoder.decode(chunk.value, { stream: true });
    }
    assertActive();
    text += decoder.decode();
    if (!text.trim()) throw new Error('Provider response is empty');
    return JSON.parse(text) as unknown;
  } finally {
    signal?.removeEventListener('abort', cancelReader);
    cancelReader();
    reader.releaseLock();
  }
}
