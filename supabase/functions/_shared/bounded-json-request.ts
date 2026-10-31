/**
 * Bound HTTP request memory AND elapsed time before attempting JSON parsing.
 * Never log the body: chat turns may contain sensitive disclosures.
 * The caller must still validate the JSON schema and rate-limit before reading.
 */
export async function readBoundedJsonRequest(
  req: Request,
  maxBytes = 128 * 1024,
  deadlineMs = 10_000,
): Promise<
  | { ok: true; value: unknown }
  | { ok: false; status: 400 | 408 | 413; error: string }
> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 ||
      !Number.isSafeInteger(deadlineMs) || deadlineMs < 1) {
    throw new Error('Invalid request body read limits');
  }
  const declared = req.headers.get('content-length');
  if (declared !== null) {
    const value = declared.trim();
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
      return { ok: false, status: 400, error: 'Invalid request length.' };
    }
    if (Number(value) > maxBytes) {
      return { ok: false, status: 413, error: 'Request payload is too large.' };
    }
  }
  if (!req.body) return { ok: false, status: 400, error: 'Invalid JSON body.' };

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { timedOut = true; reject(new Error('read deadline exceeded')); }, deadlineMs);
  });
  try {
    while (true) {
      const { done, value } = await Promise.race([reader.read(), deadline]);
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        return { ok: false, status: 413, error: 'Request payload is too large.' };
      }
      chunks.push(value);
    }
    // A declared length mismatch can indicate a truncated upload or a bogus
    // intermediary. Do not partially process the user's religious question.
    if (declared !== null && totalBytes !== Number(declared.trim())) {
      return { ok: false, status: 400, error: 'Incomplete request payload.' };
    }
    const bytes = new Uint8Array(totalBytes);
    let index = 0;
    for (const chunk of chunks) { bytes.set(chunk, index); index += chunk.byteLength; }
    // Reject broken UTF-8 rather than silently replacing bytes in a source ref.
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return timedOut
      ? { ok: false, status: 408, error: 'Request upload timed out. Please retry.' }
      : { ok: false, status: 400, error: 'Invalid JSON body.' };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    // Do not await cancellation: a malicious/stalled stream could keep the
    // handler alive. Release the reader only if it is safe to do so.
    try { void reader.cancel().catch(() => {}); } catch { /* ignore */ }
    try { reader.releaseLock(); } catch { /* pending read */ }
  }
}
