import { describe, expect, it } from "vitest";
import { affectsStoredSession, mayApplyAccountResult, sameSessionCredentials } from "./session-storage-validation";
import type { AuthSession } from "./account-api";

const key = "zakaria-ai-auth-session-v1";

describe("cross-tab account session storage changes", () => {
  it("rechecks the session when another tab replaces the exact auth key", () => {
    expect(affectsStoredSession(key, key)).toBe(true);
  });
  it("rechecks the session on a full localStorage.clear() event", () => {
    expect(affectsStoredSession(null, key)).toBe(true);
  });
  it("ignores unrelated notebook, timetable and storage keys", () => {
    expect(affectsStoredSession("zakaria-ai.study-notebook.v1", key)).toBe(false);
    expect(affectsStoredSession("zakaria_timetable_snapshot_v3", key)).toBe(false);
    expect(affectsStoredSession("", key)).toBe(false);
  });
  it("matches the current key, never an arbitrary lookalike", () => {
    expect(affectsStoredSession(key + "-other-account", key)).toBe(false);
    expect(affectsStoredSession("prefix-" + key, key)).toBe(false);
  });
});

const accountA: AuthSession = {
  access_token: "synthetic-access-a", refresh_token: "synthetic-refresh-a",
  expires_at: 1_900_000_000,
  user: { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "a@example.invalid" },
};
const accountB: AuthSession = {
  ...accountA,
  user: { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" },
};

describe("session-bound account operation results", () => {
  it("matches independently parsed copies of the exact credential snapshot", () => {
    expect(sameSessionCredentials(accountA, structuredClone(accountA))).toBe(true);
    expect(mayApplyAccountResult(3, 3, accountA, structuredClone(accountA))).toBe(true);
  });
  it("does not treat a different account as the same session", () => {
    expect(mayApplyAccountResult(3, 3, accountA, accountB)).toBe(false);
  });
  it("rejects same-account token rotation even before a storage event arrives", () => {
    expect(mayApplyAccountResult(3, 3, accountA, { ...accountA, access_token: "rotated-access" })).toBe(false);
    expect(mayApplyAccountResult(3, 3, accountA, { ...accountA, refresh_token: "rotated-refresh" })).toBe(false);
    expect(mayApplyAccountResult(3, 3, accountA, { ...accountA, expires_at: accountA.expires_at + 60 })).toBe(false);
  });
  it("rejects a result from a previous generation even after a return to the same account", () => {
    expect(mayApplyAccountResult(3, 5, accountA, accountA)).toBe(false);
  });
  it("rejects an old account result after local signout or full site clear", () => {
    expect(mayApplyAccountResult(3, 3, accountA, null)).toBe(false);
    expect(mayApplyAccountResult(3, 4, accountA, null)).toBe(false);
  });
  it("blocks an old guest login completion from replacing a new cross-tab login", () => {
    expect(mayApplyAccountResult(3, 3, null, accountB)).toBe(false);
  });
  it("allows an unchanged guest login but rejects one invalidated by a clear event", () => {
    expect(mayApplyAccountResult(3, 3, null, null)).toBe(true);
    expect(mayApplyAccountResult(3, 4, null, null)).toBe(false);
  });
  it("does not use profile email or metadata as a credential identity", () => {
    expect(sameSessionCredentials(accountA, {
      ...accountA, user: { ...accountA.user, email: "changed@example.invalid", user_metadata: { display_name: "Test" } },
    })).toBe(true);
  });
});
