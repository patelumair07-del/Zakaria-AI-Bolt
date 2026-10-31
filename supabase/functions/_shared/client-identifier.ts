/**
 * Read the client IP supplied by the trusted Supabase edge gateway.
 *
 * The target gateway must overwrite/secure these headers. This helper cannot
 * establish trust in a caller-supplied forwarding header by itself.
 */
/**
 * Normalize a single IP address, not an arbitrary header string.
 * A trusted gateway must overwrite the forwarding headers; syntax checks
 * cannot substitute for gateway trust or authenticate the original sender.
 * Avoid accepting hostnames, ports, special values like "unknown", and
 * multiple identifiers as separate rate-limit buckets.
 */
export function parseClientIp(value: string): string | null {
  const ip = value.trim();
  if (!ip || ip.length > 64) return null;
  if (ip.includes(":")) {
    // WHATWG URL host parsing validates and canonicalizes IPv6, including
    // IPv4-mapped addresses. A bare IPv6 address is required (no brackets,
    // port, scope/zone ID, or comma-separated list).
    if (!/^[0-9a-fA-F:.]+$/.test(ip)) return null;
    try {
      const normalized = new URL(`http://[${ip}]/`).hostname;
      return /^\[[0-9a-f:]+\]$/.test(normalized) ? normalized.slice(1, -1) : null;
    } catch { return null; }
  }
  // Reject alternative IPv4 spellings, octal-like leading zeros, and ports.
  if (!/^(?:0|[1-9][0-9]{0,2})(?:\.(?:0|[1-9][0-9]{0,2})){3}$/.test(ip)) return null;
  return ip.split(".").every(octet => Number(octet) <= 255) ? ip : null;
}

export function getClientIdentifier(req: Request, trustProxyIpHeaders = false): string | null {
  if (!trustProxyIpHeaders) return null;
  const rawForwarded = req.headers.get("x-forwarded-for");
  // Presence takes precedence over the fallback, including when blank. A
  // misconfigured proxy may overwrite X-Forwarded-For with an empty value
  // while leaving a caller-controlled X-Real-IP intact. Never turn that
  // header conflict into a new rate-limit identity.
  if (rawForwarded !== null) {
    const forwarded = rawForwarded.trim();
    if (!forwarded) return null;
    // A comma-separated forwarding chain is NOT an authenticated client IP.
    // Common gateways append to X-Forwarded-For, which would make its first
    // element attacker controlled. Never use that element for a rate-limit
    // bucket, even when trustProxyIpHeaders is enabled. Operators must
    // configure and verify a gateway that overwrites this header with exactly
    // one canonical address, or use a separately verified identity mechanism.
    if (forwarded.includes(",")) return null;
    return parseClientIp(forwarded);
  }
  return parseClientIp(req.headers.get("x-real-ip") ?? "");
}

/**
 * Convert an in-memory client identifier into a keyed pseudonymous value
 * before it reaches Postgres. The server-only Supabase service-role key is
 * used as the HMAC key so no additional secret is required. The key itself
 * and the raw identifier must never be logged or returned to the browser.
 */
export async function hashClientIdentifier(
  clientIdentifier: string,
  serverSecret: string,
): Promise<string | null> {
  const normalized = clientIdentifier.trim();
  if (!normalized || normalized.length > 256 || serverSecret.length < 32) return null;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(serverSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signature = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`zakaria-ai-rate-limit-v1:${normalized}`),
    );
    const hex = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `ip-hmac-v1:${hex}`;
  } catch {
    // Request protection must fail closed if keyed hashing is unavailable.
    return null;
  }
}
