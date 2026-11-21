import { describe, expect, it } from "vitest";
import { affectsStoredSession } from "./session-storage-validation";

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
