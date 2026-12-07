/**
 * Read an untrusted request body without buffering an attacker-controlled
 * amount of data. Content-Length is only an early hint; the streamed byte
 * count is authoritative because callers can omit or lie about the header.
 *
 * Returns null when the body is malformed, unreadable, or exceeds maxBytes.
 */
export async function readBoundedTextBody(request: Request, maxBytes: number): Promise<string | null> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) return null;
  const declaredLength = request.headers.get("Content-Length");
  if (declaredLength !== null) {
    if (!/^(0|[1-9][0-9]*)$/.test(declaredLength)) return null;
    const declared = Number(declaredLength);
    if (!Number.isSafeInteger(declared) || declared > maxBytes) return null;
  }
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let totalBytes = 0;
  let result = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) return null;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel("Request body exceeds the permitted size").catch(() => undefined);
        return null;
      }
      result += decoder.decode(value, { stream: true });
    }
    result += decoder.decode();
    return result;
  } catch {
    await reader.cancel("Request body could not be read").catch(() => undefined);
    return null;
  } finally {
    reader.releaseLock();
  }
}
