/**
 * A StorageEvent with a null key means another tab called localStorage.clear().
 * Browser-auth state must be revalidated in that case too, not only when the
 * dedicated session key is overwritten or removed.
 *
 * Callers must separately verify event.storageArea === window.localStorage.
 */
export function affectsStoredSession(eventKey: string | null, sessionKey: string): boolean {
  return eventKey === null || eventKey === sessionKey;
}

/**
 * Structural validation of an untrusted browser-stored Supabase session.
 * This is NOT authentication: only Supabase Auth can validate a bearer token.
 * It prevents corrupt/stale/oversized storage from being replayed into requests.
 */
import type { AuthSession } from "./account-api";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_SESSION_CHARS = 28_000;
const MAX_TOKEN_CHARS = 12_000;
const MAX_METADATA_CHARS = 4_096;
const ONE_DAY = 86_400;

export function parseUntrustedStoredSession(raw: string | null, nowSeconds = Math.floor(Date.now() / 1000)): AuthSession | null {
  if (!raw || raw.length > MAX_SESSION_CHARS || !Number.isSafeInteger(nowSeconds) || nowSeconds <= 0) return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const item = data as Record<string, unknown>;
  const user = item.user;
  if (!user || typeof user !== 'object' || Array.isArray(user)) return null;
  const u = user as Record<string, unknown>;
  if (typeof item.access_token !== 'string' || item.access_token.length < 5 || item.access_token.length > MAX_TOKEN_CHARS ||
      typeof item.refresh_token !== 'string' || item.refresh_token.length < 5 || item.refresh_token.length > MAX_TOKEN_CHARS ||
      /\s/.test(item.access_token) || /\s/.test(item.refresh_token) ||
      typeof item.expires_at !== 'number' || !Number.isSafeInteger(item.expires_at) ||
      // Supabase access tokens normally last an hour. A token expired >30 days ago
      // is not useful for automatic recovery; a token >7 days into the future is suspect.
      item.expires_at < nowSeconds - 30 * ONE_DAY || item.expires_at > nowSeconds + 7 * ONE_DAY ||
      typeof u.id !== 'string' || !UUID.test(u.id) ||
      (u.email !== undefined && (typeof u.email !== 'string' || u.email.length > 254))) return null;
  if (u.user_metadata !== undefined) {
    if (!u.user_metadata || typeof u.user_metadata !== 'object' || Array.isArray(u.user_metadata)) return null;
    try { if (JSON.stringify(u.user_metadata).length > MAX_METADATA_CHARS) return null; } catch { return null; }
  }
  return {
    access_token: item.access_token,
    refresh_token: item.refresh_token,
    expires_at: item.expires_at,
    user: { id: u.id, ...(u.email === undefined ? {} : { email: u.email as string }),
      ...(u.user_metadata === undefined ? {} : { user_metadata: u.user_metadata as Record<string, unknown> }) },
  };
}

/**
 * Compare credential snapshots, not just account IDs. An account may have
 * been signed out and signed back in, or refreshed in another tab. A late
 * operation must not overwrite that newer state before the storage event is
 * delivered. This is a browser concurrency check, not token authentication.
 */
export function sameSessionCredentials(left: AuthSession | null, right: AuthSession | null): boolean {
  if (left === null || right === null) return left === right;
  return left.user.id === right.user.id &&
    left.access_token === right.access_token &&
    left.refresh_token === right.refresh_token &&
    left.expires_at === right.expires_at;
}

export function mayApplyAccountResult(
  startedGeneration: number,
  currentGeneration: number,
  expectedStorage: AuthSession | null,
  actualStorage: AuthSession | null,
): boolean {
  return startedGeneration === currentGeneration && sameSessionCredentials(expectedStorage, actualStorage);
}
