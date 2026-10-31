import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearStoredSession,
  deleteAccount,
  getProfile,
  readStoredSession,
  refreshSession,
  requestPasswordReset,
  saveProfile,
  signIn,
  signOut,
  signUp,
  storeSession,
  updatePassword,
  type AuthSession,
} from "./account-api";

const SESSION_KEY = "zakaria-ai-auth-session-v1";
const session: AuthSession = {
  access_token: "access-test",
  refresh_token: "refresh-test",
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: { id: "00000000-0000-4000-8000-000000000123", email: "person@example.com" },
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_publishable_testpublickey789");
  const storedValues = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem(key: string) { return storedValues.get(key) ?? null; },
    setItem(key: string, value: string) { storedValues.set(key, value); },
    removeItem(key: string) { storedValues.delete(key); },
  });
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("account API", () => {
  it("stores and restores a valid session, and clears it on request", () => {
    storeSession(session);
    expect(readStoredSession()).toEqual(session);
    clearStoredSession();
    expect(readStoredSession()).toBeNull();
  });

  it("rejects a blank signup display name before creating an account", async () => {
    await expect(signUp("person@example.com", "correct-horse-battery", "   ", "adults")).rejects.toThrow("between 1 and 80 characters");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects an overlong signup display name before creating an account", async () => {
    await expect(signUp("person@example.com", "correct-horse-battery", "x".repeat(81), "adults")).rejects.toThrow("between 1 and 80 characters");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns null for a signup that requires email confirmation", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ user: { id: "00000000-0000-4000-8000-000000000123" } }));
    await expect(signUp("person@example.com", "correct-horse-battery", "Person", "adults")).resolves.toBeNull();
    expect(fetch).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/signup",
      expect.objectContaining({ method: "POST", headers: expect.objectContaining({ apikey: "sb_publishable_testpublickey789" }), body: JSON.stringify({ email: "person@example.com", password: "correct-horse-battery", data: { display_name: "Person", age_category: "adults" } }) }),
    );
  });

  it("rejects an invalid age category before making a sign-up request", async () => {
    await expect(signUp("person@example.com", "correct-horse-battery", "Person", "unknown" as never)).rejects.toThrow("Choose a valid age category");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses an under-13 account even if a caller bypasses the form", async () => {
    await expect(signUp("guardian@example.com", "correct-horse-battery", "Kid", "kids")).rejects.toThrow("children under 13 are unavailable");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses child profile updates until a verified guardian process exists", async () => {
    await expect(saveProfile(session, "Kid", "kids")).rejects.toThrow("children under 13 are unavailable");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses a server secret key in public browser configuration", async () => {
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_secret_fake-secret-key");
    await expect(signIn("person@example.com", "correct-horse-battery")).rejects.toThrow("safely configured");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends credentials to Supabase Auth and returns the session", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ...session, expires_in: 3600 }));
    await expect(signIn("person@example.com", "correct-horse-battery")).resolves.toMatchObject({
      access_token: "access-test", refresh_token: "refresh-test", user: { id: "00000000-0000-4000-8000-000000000123" },
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/token?grant_type=password",
      expect.objectContaining({ body: JSON.stringify({ email: "person@example.com", password: "correct-horse-battery" }) }),
    );
  });

  it("refreshes using the refresh token", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ...session, access_token: "new-access", refresh_token: "new-refresh", expires_in: 3600 }));
    await expect(refreshSession(session)).resolves.toMatchObject({ access_token: "new-access", refresh_token: "new-refresh" });
    expect(fetch).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/token?grant_type=refresh_token",
      expect.objectContaining({ body: JSON.stringify({ refresh_token: "refresh-test" }) }),
    );
  });

  it("does not send a profile save without the user's bearer token", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await saveProfile(session, "Person", "adults");
    expect(fetch).toHaveBeenCalledWith(
      "https://example.supabase.co/rest/v1/user_profiles?on_conflict=user_id",
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer access-test", apikey: "sb_publishable_testpublickey789" }) }),
    );
  });

  it("loads only the signed-in user's display name", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{ display_name: "Person", age_category: "adults" }]));
    await expect(getProfile(session)).resolves.toEqual({ displayName: "Person", ageCategory: "adults" });
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toContain("user_id=eq.00000000-0000-4000-8000-000000000123");
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toContain("select=display_name,age_category");
  });

  it("deletes the authenticated account through the server function and clears the local session", async () => {
    storeSession(session);
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ success: true }));
    await deleteAccount(session);
    expect(fetch).toHaveBeenCalledWith(
      "https://example.supabase.co/functions/v1/zakaria-account-delete",
      expect.objectContaining({ method: "POST", headers: expect.objectContaining({ apikey: "sb_publishable_testpublickey789", Authorization: "Bearer access-test" }), body: JSON.stringify({ confirm: "DELETE" }) }),
    );
    expect(readStoredSession()).toBeNull();
  });

  it("explains a recent-login refusal and keeps the local session", async () => {
    storeSession(session);
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ error: "recent login required", code: "recent_login_required" }, 403));
    await expect(deleteAccount(session)).rejects.toThrow("enter your password again");
    expect(readStoredSession()).toEqual(session);
  });

  it("explains a deletion rate limit", async () => {
    storeSession(session);
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ error: "slow down" }, 429));
    await expect(deleteAccount(session)).rejects.toThrow("Too many deletion attempts");
  });

  it("does not clear the local session when account deletion is not confirmed", async () => {
    storeSession(session);
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ error: "not confirmed" }, 500));
    await expect(deleteAccount(session)).rejects.toThrow("could not be deleted");
    expect(readStoredSession()).toEqual(session);
  });

  it("requests a password-reset email with the current app return URL", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({}));
    await requestPasswordReset(" person@example.com ", "https://app.example.com");
    expect(fetch).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/recover?redirect_to=https%3A%2F%2Fapp.example.com%2F",
      expect.objectContaining({ method: "POST", headers: expect.objectContaining({ apikey: "sb_publishable_testpublickey789" }), body: JSON.stringify({ email: "person@example.com" }) }),
    );
  });

  it("rejects an invalid password-reset redirect before making a request", async () => {
    await expect(requestPasswordReset("person@example.com", "javascript:alert(1)")).rejects.toThrow("return address is invalid");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("updates a password using the recovery access token and clears any old local session", async () => {
    storeSession(session);
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ id: "00000000-0000-4000-8000-000000000123" }));
    await updatePassword("recovery-access-token", "new-strong-password");
    expect(fetch).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/user",
      expect.objectContaining({ method: "PUT", headers: expect.objectContaining({ apikey: "sb_publishable_testpublickey789", Authorization: "Bearer recovery-access-token" }), body: JSON.stringify({ password: "new-strong-password" }) }),
    );
    expect(readStoredSession()).toBeNull();
  });

  it("does not sign out another account when a different recovery token succeeds", async () => {
    const otherSession: AuthSession = {
      ...session,
      user: { ...session.user, id: "00000000-0000-4000-8000-000000000456" },
    };
    storeSession(otherSession);
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ id: session.user.id }));
    await expect(updatePassword("recovery-access-token", "new-strong-password")).resolves.toBe(session.user.id);
    expect(readStoredSession()).toEqual(otherSession);
  });

  it("rejects ambiguous password recovery confirmation without touching another session", async () => {
    storeSession(session);
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ result: "ok" }));
    await expect(updatePassword("recovery-access-token", "new-strong-password"))
      .rejects.toThrow("did not confirm which account");
    expect(readStoredSession()).toEqual(session);
  });

  it("rejects too-short passwords before contacting Supabase", async () => {
    await expect(updatePassword("recovery-access-token", "short")).rejects.toThrow("between 8 and 128 characters");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("clears local session even if server revocation is rejected", async () => {
    storeSession(session);
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 401 }));
    await signOut(session);
    expect(readStoredSession()).toBeNull();
  });

  it("surfaces server authentication errors without creating a session", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ msg: "Invalid login credentials" }, 400));
    await expect(signIn("person@example.com", "wrong-password")).rejects.toThrow("Authentication was not accepted");
    expect(readStoredSession()).toBeNull();
  });

  it("fails closed when the Supabase public configuration is missing", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    await expect(signIn("person@example.com", "correct-horse-battery")).rejects.toThrow("Accounts are not safely configured");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not accept an auth response without required session tokens", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ access_token: "only-access", user: { id: "00000000-0000-4000-8000-000000000123" } }));
    await expect(signIn("person@example.com", "correct-horse-battery")).rejects.toThrow("Check your email to confirm");
  });


  it("clears the local session when server sign-out cannot be reached", async () => {
    storeSession(session);
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError("Network unavailable"));
    await expect(signOut(session)).rejects.toThrow("Signed out on this device");
    expect(readStoredSession()).toBeNull();
  });

  it("rejects blank profile names before making a network request", async () => {
    await expect(saveProfile(session, "   ", "adults")).rejects.toThrow("between 1 and 80 characters");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects profile names longer than the database limit", async () => {
    await expect(saveProfile(session, "x".repeat(81), "adults")).rejects.toThrow("between 1 and 80 characters");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("trims profile names before saving", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await saveProfile(session, "  Person  ", "adults");
    expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))).toEqual({ user_id: "00000000-0000-4000-8000-000000000123", display_name: "Person", age_category: "adults" });
  });

  it("clears malformed stored session data", () => {
    localStorage.setItem(SESSION_KEY, "not-json");
    expect(readStoredSession()).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it.each([0, -1, 0.5, 604801, "3600", null, {}, Number.MAX_SAFE_INTEGER])("rejects invalid auth token expiry %s", async (expires_in) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ...session, expires_in }));
    await expect(signIn("person@example.com", "correct-horse-battery")).rejects.toThrow("Check your email");
    expect(readStoredSession()).toBeNull();
  });

  it.each([
    { access_token: "ab", refresh_token: "good-refresh" },
    { access_token: "good-access", refresh_token: "too short" },
    { access_token: ["fake"], refresh_token: "good-refresh" },
    { access_token: "good-access", refresh_token: 42 },
    { access_token: "good-access", refresh_token: "good-refresh", user: { id: "not-a-uuid" } },
    { access_token: "good-access", refresh_token: "good-refresh", user: null },
    { access_token: "good-access", refresh_token: "good-refresh", user: { id: "00000000-0000-4000-8000-000000000123", user_metadata: { extra: "x".repeat(10000) } } },
  ])("refuses malformed authentication responses: %#", async (overrides) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ...session, expires_in: 3600, ...overrides }));
    await expect(signIn("person@example.com", "correct-horse-battery")).rejects.toThrow("Check your email");
    expect(readStoredSession()).toBeNull();
  });

  it("rejects a refresh response belonging to another user", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ...session, expires_in: 3600, user: { id: "00000000-0000-4000-8000-000000000456" } }));
    await expect(refreshSession(session)).rejects.toThrow("did not match your account");
  });

  it("bounds and sanitises metadata profile fallback on REST failure", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ error: "offline" }, 503));
    await expect(getProfile({ ...session, user: { ...session.user, user_metadata: { display_name: "x".repeat(1000), age_category: "adults" } } })).resolves.toEqual({ displayName: null, ageCategory: "adults" });
  });

  it("falls back to safe profile metadata when REST returns a malformed row", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse([{ display_name: ["unsafe"], age_category: {} }]));
    await expect(getProfile({ ...session, user: { ...session.user, user_metadata: { display_name: "  Person  ", age_category: "adults" } } })).resolves.toEqual({ displayName: "Person", ageCategory: "adults" });
  });

});
