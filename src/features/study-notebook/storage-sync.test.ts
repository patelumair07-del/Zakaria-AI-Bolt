import { describe, expect, it } from "vitest";
import { affectsNotebookStorageKey } from "./storage-sync";

const guestKey = "zakaria-ai.study-notebook.v1";
const accountKey = "zakaria-ai.study-notebook.v1.account.123";

describe("private notebook cross-tab storage changes", () => {
  it("responds to changes for the active guest or signed-in notebook only", () => {
    expect(affectsNotebookStorageKey(guestKey, guestKey)).toBe(true);
    expect(affectsNotebookStorageKey(accountKey, accountKey)).toBe(true);
    expect(affectsNotebookStorageKey(guestKey, accountKey)).toBe(false);
    expect(affectsNotebookStorageKey(accountKey, guestKey)).toBe(false);
  });
  it("treats localStorage.clear() in another tab as clearing every notebook", () => {
    expect(affectsNotebookStorageKey(null, guestKey)).toBe(true);
    expect(affectsNotebookStorageKey(null, accountKey)).toBe(true);
  });
  it("ignores unrelated storage keys, including device progress", () => {
    expect(affectsNotebookStorageKey("zakaria-ai.student-progress.v1", guestKey)).toBe(false);
    expect(affectsNotebookStorageKey("", accountKey)).toBe(false);
  });
});
