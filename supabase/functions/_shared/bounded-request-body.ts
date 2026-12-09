/**
 * Read an untrusted request body without buffering an attacker-controlled
 * amount of data. Content-Length is only an early hint; the streamed byte
 * count is authoritative because callers can omit or lie about the header.
 *
 * Returns null when the body is malformed, unreadable, or exceeds maxBytes.
 */
function cancelBody(body: ReadableStream<Uint8Array> | null, reason: string): void {
  // Cancellation is best-effort and must never hold the rejection path open.
  // A hostile or broken stream source may return a promise that never settles.
  if (body) void body.cancel(reason).catch(() => undefined);
}

export async function readBoundedTextBody(request: Request, maxBytes: number): Promise<string | null> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
    cancelBody(request.body, "Invalid request body size limit");
    return null;
  }
  const declaredLength = request.headers.get("Content-Length");
  if (declaredLength !== null) {
    // HTTP Content-Length uses decimal digits; leading zeroes are valid.
    if (!/^[0-9]+$/.test(declaredLength)) {
      cancelBody(request.body, "Malformed Content-Length");
      return null;
    }
    const declared = Number(declaredLength);
    if (!Number.isSafeInteger(declared) || declared > maxBytes) {
      cancelBody(request.body, "Request body exceeds the permitted size");
      return null;
    }
  }
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let totalBytes = 0;
  let result = "";
  const cancelReader = (reason: string) => {
    void reader.cancel(reason).catch(() => undefined);
  };
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) {
        cancelReader("Request body contained an invalid chunk");
        return null;
      }
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        cancelReader("Request body exceeds the permitted size");
        return null;
      }
      result += decoder.decode(value, { stream: true });
    }
    result += decoder.decode();
    return result;
  } catch {
    cancelReader("Request body could not be read");
    return null;
  } finally {
    reader.releaseLock();
  }
}
