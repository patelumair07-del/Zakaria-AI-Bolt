/**
 * v168: account-boundary regressions (runtime guards + source wiring).
 * All tests use synthetic inputs. They do not connect to a live account.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { affectsStoredSession } from "../src/features/session-storage-validation.ts";
import { createPrivateArchiveGuard } from "../src/features/private-archive-guard.ts";

const source = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const account = source("src/components/AccountPanel.tsx");
const app = source("src/App.tsx");
const saved = source("src/components/SavedConversations.tsx");
const api = source("src/features/saved-conversations-api.ts");
const rest = source("src/features/public-rest-client.ts");
const key = "zakaria-ai-auth-session-v1";

const checks = [
  ["exact auth key triggers session revalidation", () => assert.equal(affectsStoredSession(key, key), true)],
  ["localStorage.clear triggers session revalidation", () => assert.equal(affectsStoredSession(null, key), true)],
  ["unrelated notebook key does not reidentify an account", () => assert.equal(affectsStoredSession("zakaria-ai.study-notebook.v1", key), false)],
  ["lookalike session key is not accepted", () => assert.equal(affectsStoredSession(key + "-another", key), false)],
  ["auth listener excludes sessionStorage and other storage areas", () => assert.match(account, /event\.storageArea !== window\.localStorage/)],
  ["auth listener imports the full-clear helper", () => assert.match(account, /import \{[^}]*\baffectsStoredSession\b[^}]*\} from "\.\.\/features\/session-storage-validation"/)],
  ["auth listener invokes full-clear helper on StorageEvent.key", () => assert.match(account, /affectsStoredSession\(event\.key, SESSION_KEY\)/)],
  ["auth listener re-reads actual current storage after clear", () => assert.match(account, /const latest = readStoredSession\(\)/)],
  ["App clears private chat when account identity changes", () => assert.match(app, /activeAccountIdRef\.current !== nextId[\s\S]{0,160}clearChat\(\)/)],
  ["App revokes context-sharing consent on account change", () => assert.match(app, /setIncludeChatHistory\(false\)/)],
  ["saved-chat list API accepts owner abort signal", () => assert.match(api, /listSavedConversations\(session: AuthSession, signal\?: AbortSignal\)/)],
  ["saved-chat write API accepts owner abort signal", () => assert.match(api, /saveConversation\(session: AuthSession, inputMessages: ChatMessage\[\], signal\?: AbortSignal\)/)],
  ["saved-chat delete API accepts owner abort signal", () => assert.match(api, /deleteSavedConversation\(session: AuthSession, id: string, signal\?: AbortSignal\)/)],
  ["account list load passes real abort signal", () => assert.match(saved, /listSavedConversations\(session, ticket\.controller\.signal\)/)],
  ["account save passes real abort signal", () => assert.match(saved, /saveConversation\(session, messages, ticket\.controller\.signal\)/)],
  ["account deletion passes real abort signal", () => assert.match(saved, /deleteSavedConversation\(session, id, ticket\.controller\.signal\)/)],
  ["account results are owned by a monotonic epoch", () => assert.match(saved, /ticket\.epoch === requestEpochRef\.current/)],
  ["account results are tied to same current session", () => assert.match(saved, /ticket\.owner === activeSessionRef\.current/)],
  ["outdated fetch result is rejected before displaying records", () => assert.match(saved, /if \(!isCurrentRequest\(ticket\)\) return;\s+setItems\(loaded\)/)],
  ["session change invalidates and aborts old data reads", () => assert.match(saved, /requestEpochRef\.current \+= 1;\s+requestAbortRef\.current\?\.abort\(\)/)],
  ["encrypted backup checks guard after async crypto", () => assert.match(saved, /await encryptBackup\([\s\S]{0,240}if \(!safeToDownload\(\)\) return/)],
  ["encrypted export cancelled on tab-hide", () => assert.match(saved, /onVisibility[^\n]*encryptedExportGuardRef\.current\.invalidate\(\)/)],
  ["encrypted export cancelled on page exit", () => assert.match(saved, /onPageExit[^\n]*encryptedExportGuardRef\.current\.invalidate\(\)/)],
  ["encrypted export invalidated on session credential changes", () => assert.match(saved, /\[session\.user\.id, session\.access_token, clearArchive\]/)],
  ["shared HTTP body and fetch are in the same abort race", () => assert.match(rest, /Promise\.race\(\[work, abortPromise\]\)/)],
  ["shared REST refuses a pre-aborted request before fetch", () => assert.match(rest, /if \(options\.signal\?\.aborted\) throw aborted\(\)/)],
  ["private archive guard does not accept stale decrypted data", () => {
    const guard = createPrivateArchiveGuard();
    const first = guard.begin();
    assert.equal(guard.isCurrent(first, true), true);
    guard.invalidate();
    assert.equal(guard.isCurrent(first, true), false);
    const second = guard.begin();
    assert.equal(guard.isCurrent(second, false), false);
    guard.dispose();
    assert.equal(guard.isCurrent(second, true), false);
  }],
];
for (const [label, run] of checks) {
  run();
  console.log("PASS v168: " + label);
}
console.log("v168 account/session/privacy race checks passed: " + checks.length + "/" + checks.length);
