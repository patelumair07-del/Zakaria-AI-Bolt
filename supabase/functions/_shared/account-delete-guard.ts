/**
 * Server-side guards for permanent account deletion.
 *
 * The browser's "type DELETE" box is only a convenience. These checks make the
 * server refuse to delete unless (1) the request body confirms deletion,
 * (2) the session came from a RECENT interactive sign-in, and (3) the account is
 * not being hammered with attempts (v110: PostgreSQL-backed). A refreshed or stolen long-lived session alone
 * is not enough.
 */
export const RECENT_LOGIN_WINDOW_SECONDS = 300;
export const MAX_DELETE_ATTEMPTS = 5;
export const DELETE_ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
export const MAX_DELETE_BODY_BYTES = 1024;

// Authentication methods that prove a person interacted just now. Token refresh,
// anonymous and unknown methods are deliberately not listed.
const INTERACTIVE_AMR_METHODS = new Set(["password", "otp", "magiclink", "oauth", "sso/saml", "totp", "webauthn", "mfa/totp", "mfa/phone", "mfa/webauthn"]);

function base64UrlToString(value: string): string | null {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Reads the claims of a JWT WITHOUT verifying its signature. Only call this on a
 * token that Supabase Auth has already verified with getUser().
 */
export function readJwtClaims(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const json = base64UrlToString(parts[1]);
  if (!json) return null;
  try {
    const claims = JSON.parse(json) as unknown;
    return typeof claims === "object" && claims !== null && !Array.isArray(claims) ? claims as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** True only if the token records an interactive sign-in within the window. */
export function hasRecentInteractiveLogin(token: string, nowSeconds: number, windowSeconds = RECENT_LOGIN_WINDOW_SECONDS): boolean {
  const claims = readJwtClaims(token);
  const amr = claims?.amr;
  if (!Array.isArray(amr)) return false;
  return amr.some((entry) => {
    if (typeof entry !== "object" || entry === null) return false;
    const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
    if (typeof method !== "string" || !INTERACTIVE_AMR_METHODS.has(method)) return false;
    if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) return false;
    const age = nowSeconds - timestamp;
    return age >= -60 && age <= windowSeconds; // small allowance for clock skew
  });
}

/** The request body must be exactly {"confirm":"DELETE"}-style JSON. */
export function isDeletionConfirmed(rawBody: string): boolean {
  if (rawBody.length === 0 || rawBody.length > MAX_DELETE_BODY_BYTES) return false;
  try {
    const parsed = JSON.parse(rawBody) as unknown;
    return typeof parsed === "object" && parsed !== null && (parsed as { confirm?: unknown }).confirm === "DELETE";
  } catch {
    return false;
  }
}

const attempts = new Map<string, number[]>();

/**
 * Legacy in-memory limiter, preserved ONLY for existing compatibility tests.
 * SECURITY: the v110 Edge handler does NOT use this helper; it requires the
 * shared, atomic PostgreSQL reserve_account_deletion_attempt RPC instead.
 */
export function allowDeletionAttempt(accountId: string, nowMs: number): boolean {
  const recent = (attempts.get(accountId) ?? []).filter((t) => nowMs - t < DELETE_ATTEMPT_WINDOW_MS);
  if (recent.length >= MAX_DELETE_ATTEMPTS) {
    attempts.set(accountId, recent);
    return false;
  }
  recent.push(nowMs);
  attempts.set(accountId, recent);
  if (attempts.size > 5000) {
    for (const [key, times] of attempts) {
      if (times.every((t) => nowMs - t >= DELETE_ATTEMPT_WINDOW_MS)) attempts.delete(key);
    }
  }
  return true;
}

export function resetDeletionAttemptsForTests(): void {
  attempts.clear();
}
