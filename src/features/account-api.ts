import { readPublicRestJson } from "./public-rest-client.ts";
import { parseUntrustedStoredSession } from "./session-storage-validation.ts";
import { validateSupabaseBrowserConfig } from "./auth-client-security.ts";
import { isAgeCategory, type AgeCategory } from "./daily-deen/age-groups";
export const SESSION_KEY = "zakaria-ai-auth-session-v1";

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email?: string; user_metadata?: Record<string, unknown> };
}
interface AuthResponse {
  access_token?: string; refresh_token?: string; expires_in?: number;
  user?: { id: string; email?: string; user_metadata?: Record<string, unknown> }; error?: string; error_description?: string; msg?: string; message?: string;
}
function config() {
  return validateSupabaseBrowserConfig(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY,
    import.meta.env.DEV === true,
  );
}
/** Refuse redirects (which could forward credentials), disable caching and bound hangs. */
function secureFetch(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...init,
    cache: "no-store",
    redirect: "error",
    credentials: "omit",
    signal: AbortSignal.timeout(10000),
  });
}
async function authRequest(path: string, body: Record<string, unknown>): Promise<AuthResponse> {
  const { url, key } = config();
  let response: Response;
  try {
    response = await secureFetch(`${url}/auth/v1/${path}`, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: key }, body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the authentication service securely. Please try again.");
  }
  const data: unknown = await readPublicRestJson(response, 64 * 1024).catch(() => null);
  if (!response.ok) {
    if (response.status === 429) throw new Error("Too many authentication requests. Please try again later.");
    if (response.status === 400 || response.status === 401 || response.status === 422) {
      throw new Error("Authentication was not accepted. Check your details, email confirmation or recovery link.");
    }
    throw new Error("Authentication service temporarily unavailable. Please try again later.");
  }
  return data && typeof data === "object" && !Array.isArray(data) ? data as AuthResponse : {};
}
/** Auth responses are network input, not automatically trusted browser sessions. */
function asSession(data: AuthResponse): AuthSession {
  const unavailable = "Check your email to confirm the account, then sign in. If confirmation is disabled, try signing in.";
  const lifetime = data.expires_in;
  // Reject missing, negative, non-integer and implausibly long server lifetimes.
  if (typeof lifetime !== "number" || !Number.isSafeInteger(lifetime) || lifetime < 1 || lifetime > 7 * 86_400) {
    throw new Error(unavailable);
  }
  const candidate = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + lifetime,
    user: data.user,
  };
  const validated = parseUntrustedStoredSession(JSON.stringify(candidate));
  if (!validated) throw new Error(unavailable);
  return validated;
}
function safeProfileDisplayName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= 80 ? trimmed : null;
}
function metadataProfile(metadata: unknown): SavedProfile | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const value = metadata as Record<string, unknown>;
  return {
    displayName: safeProfileDisplayName(value.display_name),
    ageCategory: isAgeCategory(value.age_category) ? value.age_category : null,
  };
}
/** Form validation is not a security boundary: public functions validate inputs too. */
function cleanAccountEmail(email: string): string {
  if (typeof email !== "string") throw new Error("Enter a valid email address.");
  const value = email.trim();
  if (value.length < 3 || value.length > 254 || /[\s\x00-\x1f\x7f]/.test(value) ||
      !/^[^@]+@[^@]+\.[^@]+$/.test(value)) throw new Error("Enter a valid email address.");
  return value;
}
function validateNewPassword(password: string): string {
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new Error("Password must be between 8 and 128 characters.");
  }
  return password;
}
function validateExistingPassword(password: string): string {
  if (typeof password !== "string" || password.length < 1 || password.length > 4096) {
    throw new Error("Enter your password to sign in.");
  }
  return password;
}
function cleanDisplayName(displayName: string): string {
  const cleanName = displayName.trim();
  if (cleanName.length < 1 || cleanName.length > 80) throw new Error("Display name must be between 1 and 80 characters.");
  return cleanName;
}
export async function signUp(email: string, password: string, displayName: string, ageCategory: AgeCategory): Promise<AuthSession | null> {
  const cleanName = cleanDisplayName(displayName);
  const cleanEmail = cleanAccountEmail(email);
  validateNewPassword(password);
  if (!isAgeCategory(ageCategory)) throw new Error("Choose a valid age category.");
  if (ageCategory === "kids") throw new Error("Accounts for children under 13 are unavailable until a verified guardian process is approved. Use the public learning tools with adult supervision.");
  const data = await authRequest("signup", { email: cleanEmail, password, data: { display_name: cleanName, age_category: ageCategory } });
  if (!data.access_token) return null;
  return asSession(data);
}
export async function signIn(email: string, password: string): Promise<AuthSession> {
  return asSession(await authRequest("token?grant_type=password", { email: cleanAccountEmail(email), password: validateExistingPassword(password) }));
}
export async function refreshSession(session: AuthSession): Promise<AuthSession> {
  const refreshed = asSession(await authRequest("token?grant_type=refresh_token", { refresh_token: session.refresh_token }));
  // Never allow a refresh response to silently switch the signed-in account.
  if (refreshed.user.id !== session.user.id) throw new Error("The refreshed session did not match your account. Sign in again.");
  return refreshed;
}
export function storeSession(session: AuthSession) {
  const raw = JSON.stringify(session);
  if (!parseUntrustedStoredSession(raw)) throw new Error("Invalid or oversized authentication session. Sign in again.");
  localStorage.setItem(SESSION_KEY, raw);
}
export function clearStoredSession() {
  try { localStorage.removeItem(SESSION_KEY); }
  catch { throw new Error("Browser storage is unavailable. Close this tab and clear website data before using another account."); }
}
export function readStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const validated = parseUntrustedStoredSession(raw);
    if (!validated) clearStoredSession();
    return validated;
  } catch {
    // Storage may be disabled. Never attempt another unguarded storage operation
    // from inside this catch block: doing so can crash account initialization.
    return null;
  }
}
/** A late sign-out/deletion response must not erase another account's session. */
export function clearStoredSessionForAccount(session: AuthSession): boolean {
  const current = readStoredSession();
  if (current && current.user.id !== session.user.id) return false;
  clearStoredSession();
  return true;
}
export async function signOut(session: AuthSession) {
  let response: Response;
  try {
    const { url, key } = config();
    response = await secureFetch(`${url}/auth/v1/logout`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${session.access_token}` } });
  } catch {
    clearStoredSessionForAccount(session);
    throw new Error("Signed out on this device, but the server could not confirm session revocation.");
  }
  clearStoredSessionForAccount(session);
  if (!response.ok && response.status !== 401) throw new Error("Signed out on this device, but the server could not confirm session revocation.");
}
export async function saveProfile(session: AuthSession, displayName: string, ageCategory: AgeCategory) {
  const cleanName = cleanDisplayName(displayName);
  if (!isAgeCategory(ageCategory)) throw new Error("Choose a valid age category.");
  if (ageCategory === "kids") throw new Error("Accounts for children under 13 are unavailable until a verified guardian process is approved. Use the public learning tools with adult supervision.");
  const { url, key } = config();
  const response = await secureFetch(`${url}/rest/v1/user_profiles?on_conflict=user_id`, {
    method: "POST", headers: { apikey: key, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: session.user.id, display_name: cleanName, age_category: ageCategory }),
  });
  if (!response.ok) {
    throw new Error(response.status === 404 || response.status === 401 ? "Signed in, but profile storage is not ready. The database migration may not be applied." : "Signed in, but your profile could not be saved. Please try again.");
  }
}
export async function updateProfile(session: AuthSession, displayName: string, ageCategory: AgeCategory) { await saveProfile(session, displayName, ageCategory); }

export interface SavedProfile { displayName: string | null; ageCategory: AgeCategory | null }
export async function getProfile(session: AuthSession): Promise<SavedProfile | null> {
  const { url, key } = config();
  const response = await secureFetch(`${url}/rest/v1/user_profiles?select=display_name,age_category&user_id=eq.${encodeURIComponent(session.user.id)}&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${session.access_token}` },
  });
  const fallback = metadataProfile(session.user.user_metadata);
  if (!response.ok) return fallback;
  const payload: unknown = await readPublicRestJson(response, 32 * 1024);
  // A malformed or compromised API response must never crash the account panel.
  const rows = Array.isArray(payload) ? payload : [];
  const candidate: unknown = rows[0];
  const row = candidate && typeof candidate === "object" && !Array.isArray(candidate)
    ? candidate as { display_name?: unknown; age_category?: unknown } : null;
  if (!row) return fallback;
  return {
    displayName: safeProfileDisplayName(row.display_name) ?? fallback?.displayName ?? null,
    ageCategory: isAgeCategory(row.age_category) ? row.age_category : fallback?.ageCategory ?? null,
  };
}


/** Permanently delete the authenticated account through a server-side admin function. */
export async function deleteAccount(session: AuthSession): Promise<void> {
  const { url, key } = config();
  let response: Response;
  try {
    response = await secureFetch(`${url}/functions/v1/zakaria-account-delete`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: "DELETE" }),
    });
  } catch {
    throw new Error("Could not reach the account-deletion service. Your account may still exist; please sign in and check before retrying.");
  }
  if (!response.ok) {
    throw new Error(response.status === 401 ? "Your session has expired. Sign in again before deleting your account." : response.status === 403 ? "For your security, enter your password again to delete your account." : response.status === 429 ? "Too many deletion attempts. Please wait a few minutes and try again." : "The account could not be deleted. Please try again later.");
  }
  const result: unknown = await readPublicRestJson(response, 64 * 1024).catch(() => null);
  if (typeof result !== "object" || result === null || (result as { success?: unknown }).success !== true) {
    throw new Error("The server did not confirm account deletion. Please check your account status before retrying.");
  }
  clearStoredSessionForAccount(session);
}


/** Request a password-reset email. The redirect must be allowlisted in Supabase Auth settings. */
export async function requestPasswordReset(email: string, redirectTo: string): Promise<void> {
  const cleanEmail = cleanAccountEmail(email);
  let redirect: URL;
  try { redirect = new URL(redirectTo); }
  catch { throw new Error("The password-reset return address is invalid."); }
  const isDevLoopback = import.meta.env.DEV === true && redirect.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(redirect.hostname);
  if ((redirect.protocol !== "https:" && !isDevLoopback) || redirect.username || redirect.password ||
      redirect.hash || redirect.search || redirect.pathname !== "/" ||
      (typeof window !== "undefined" && redirect.origin !== window.location.origin)) {
    throw new Error("The password-reset return address is invalid.");
  }
  await authRequest(`recover?redirect_to=${encodeURIComponent(redirect.toString())}`, { email: cleanEmail });
}

/** Complete a recovery link using its short-lived access token; never store that token. */
export async function updatePassword(accessToken: string, password: string): Promise<string> {
  if (typeof accessToken !== "string" || accessToken.length < 5 || accessToken.length > 12_000 || /\s/.test(accessToken)) {
    throw new Error("The password-reset link is invalid or expired. Request a new one.");
  }
  validateNewPassword(password);
  const { url, key } = config();
  let response: Response;
  try {
    response = await secureFetch(`${url}/auth/v1/user`, {
      method: "PUT",
      headers: { apikey: key, Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
  } catch {
    throw new Error("Could not reach the password service. Please try again.");
  }
  if (!response.ok) {
    throw new Error(response.status === 401 ? "The password-reset link is invalid or expired. Request a new one." : "Could not update your password. Please try again.");
  }
  // Supabase Auth's PUT /user returns the updated user. A successful HTTP
  // status alone does not identify who owned the recovery token: never clear
  // another user's saved session after following a different account's link.
  // If the response is malformed, the password might have changed, but we
  // must not report verified completion or erase unrelated credentials.
  const changedUser: unknown = await readPublicRestJson(response, 64 * 1024).catch(() => null);
  const changedId = changedUser && typeof changedUser === "object" && !Array.isArray(changedUser)
    ? (changedUser as { id?: unknown }).id : null;
  if (typeof changedId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(changedId)) {
    throw new Error("The password service did not confirm which account was updated. Your password may have changed; try signing in before requesting another reset.");
  }
  // A recovery action must not sign out a completely different account.
  // If storage is inaccessible, do not assume or attempt to change its state.
  const current = readStoredSession();
  if (current?.user.id === changedId) clearStoredSessionForAccount(current);
  return changedId;
}
