import { parseClientIp } from "../../../supabase/functions/_shared/client-identifier.ts";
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
 * Extracts a candidate client IP from request headers.
 *
 * Returns null when no usable value is present. Forwarding headers are only
 * trustworthy if the hosting platform overwrites them; this helper cannot
 * establish that trust on its own.
 */
// Legacy frontend-side test utility. Like the live Edge helper, forwarding
// headers are untrusted unless a separate deployment verification opted in.
// Do not use this helper in the browser as proof of a real client address.
export function extractClientIp(
  headers: { get(name: string): string | null },
  trustProxyIpHeaders = false,
): string | null {
  if (!trustProxyIpHeaders) return null;
  const rawForwarded = headers.get("x-forwarded-for");
  // Do not fall back to potentially caller-supplied X-Real-IP when a gateway
  // explicitly emitted an empty X-Forwarded-For. Mirror the Edge handler.
  if (rawForwarded !== null) {
    const forwarded = rawForwarded.trim();
    if (!forwarded) return null;
    // A forwarded chain may begin with an attacker-supplied address.
    return forwarded.includes(",") ? null : parseClientIp(forwarded);
  }
  return parseClientIp(headers.get("x-real-ip") ?? "");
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
