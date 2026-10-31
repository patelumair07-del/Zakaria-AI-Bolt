/**
 * Read a provider JSON response without allowing an unbounded response body.
 * The caller owns the AbortController and must keep its deadline active
 * throughout this function, not just during the initial fetch().
 */
export async function readBoundedJsonResponse(
  response: Response,
  maxBytes = 128 * 1024,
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
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      received += chunk.value.byteLength;
      if (received > maxBytes) throw new Error('Provider response exceeds allowed size');
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    if (!text.trim()) throw new Error('Provider response is empty');
    return JSON.parse(text) as unknown;
  } finally {
    reader.releaseLock();
    // If the response is still streaming when the byte cap is hit, cancel it
    // without awaiting a potentially stalled provider cancellation request.
    try { void response.body.cancel().catch(() => {}); } catch { /* ignored */ }
  }
}
