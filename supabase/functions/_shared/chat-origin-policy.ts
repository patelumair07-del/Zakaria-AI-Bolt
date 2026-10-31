/**
 * CORS is a browser boundary, not authentication or protection from curl.
 * Explicitly restrict which HTTPS web apps can call the paid public chat API
 * in a browser. Missing/malformed configuration fails closed for Origin-bearing
 * requests; trusted server-side probes without Origin remain possible.
 */
export interface ChatOriginDecision {
  allowed: boolean;
  headers: Record<string, string>;
}

export function parseAllowedChatOrigins(raw: string | undefined | null): ReadonlySet<string> | null {
  if (!raw || raw.length > 2048) return null;
  const allowed = new Set<string>();
  for (const item of raw.split(',')) {
    const candidate = item.trim();
    if (!candidate || allowed.size >= 16 || candidate.length > 253) return null;
    try {
      const url = new URL(candidate);
      // Reject wildcard, opaque/null origins, insecure HTTP, credentials,
      // paths, queries, fragments and noncanonical host spellings.
      if (
        url.protocol !== 'https:' || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash ||
        url.origin !== candidate
      ) return null;
    } catch {
      return null;
    }
    allowed.add(candidate);
  }
  return allowed.size ? allowed : null;
}

export function evaluateChatOrigin(
  header: string | null,
  configuredOrigins: string | undefined | null,
): ChatOriginDecision {
  const headers: Record<string, string> = { Vary: 'Origin' };
  if (header === null) {
    // For curl/CI health checks that do not implement browser CORS.
    // Keep full server-side rate limits and other checks for these callers.
    return { allowed: true, headers };
  }
  const allowed = parseAllowedChatOrigins(configuredOrigins);
  if (!allowed || !allowed.has(header)) return { allowed: false, headers };
  return { allowed: true, headers: { ...headers, 'Access-Control-Allow-Origin': header } };
}
