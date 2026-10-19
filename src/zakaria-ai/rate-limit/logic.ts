/**
 * Rate-limit decision logic — pure functions that can be unit tested
 * independently of the edge function's Deno runtime.
 *
 * The edge function uses these same constants and the same fixed-window
 * algorithm. The actual database interaction (calling increment_rate_limit
 * via Supabase RPC) is mocked in tests.
 */

export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 10;

/**
 * Computes the fixed-window start timestamp for a given moment.
 * All requests within the same 60-second window share the same windowStart.
 */
export function getWindowStart(now: number, windowMs: number = RATE_LIMIT_WINDOW_MS): number {
  return Math.floor(now / windowMs) * windowMs;
}

/**
 * Given the current count for a window, decides whether the request is allowed.
 */
export function isAllowed(count: number, maxRequests: number = RATE_LIMIT_MAX_REQUESTS): boolean {
  return count <= maxRequests;
}

/**
 * Extracts the client IP from request headers.
 * Returns "unknown" if no IP header is present.
 */
export function extractClientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "unknown";
}

/**
 * Simulates the rate-limit check result for testing.
 * Given a sequence of request counts (simulating what the RPC would return
 * for each consecutive request), returns which requests would be allowed.
 */
export function simulateRateLimitSequence(
  counts: number[],
  maxRequests: number = RATE_LIMIT_MAX_REQUESTS,
): boolean[] {
  return counts.map((count) => isAllowed(count, maxRequests));
}
