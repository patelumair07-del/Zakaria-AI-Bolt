import test from "node:test";
import assert from "node:assert/strict";
import { auditMigrationHistory } from "./rc98-migration-history-preflight.mjs";

test("exact version and name match is the only reconciled state", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: ["20261031090755_create_users.sql"],
  });
  assert.equal(result.status, "RECONCILED");
  assert.deepEqual(result.counts, {
    remote: 1, exactMatches: 1, exactArchiveMatches: 0, recoverableByNameOnly: 0, unresolvedRemote: 0,
    versionConflicts: 0, activeNameConflicts: 0, activeLocalOnly: 0, pendingLocalMigrations: 0,
    unexpectedLocalOnly: 0, archivedUnmatched: 0,
  });
});

test("same name with a different timestamp is recoverable evidence, not an exact match", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: [],
    archiveFiles: ["20261016102200_create_users.sql"],
  });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.counts.recoverableByNameOnly, 1);
  assert.equal(result.counts.exactMatches, 0);
});

test("remote migration with no source remains unresolved and blocks", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "missing_source" }],
    activeFiles: [],
  });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.unresolvedRemote[0].reason, "no-source-candidate");
});

test("duplicate versions fail closed", () => {
  assert.throws(() => auditMigrationHistory({
    remoteMigrations: [
      { version: "20261031090755", name: "one" },
      { version: "20261031090755", name: "two" },
    ],
    activeFiles: [],
  }), /Duplicate remote migration version/);
});

test("same timestamp with a different name is a hard conflict", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "remote_name" }],
    activeFiles: ["20261031090755_local_name.sql"],
  });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.counts.versionConflicts, 1);
});

test("a future local migration is reported as pending without hiding history drift", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: [
      "20261031090755_create_users.sql",
      "20261126180500_new_policy.sql",
    ],
  });
  assert.equal(result.status, "RECONCILED_WITH_PENDING");
  assert.deepEqual(result.pendingLocalMigrations.map(x => x.name), ["new_policy"]);
  assert.equal(result.counts.unexpectedLocalOnly, 0);
});

test("an old local-only migration remains a hard blocker", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: [
      "20261031090755_create_users.sql",
      "20261030000000_stale_migration.sql",
    ],
  });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.counts.unexpectedLocalOnly, 1);
});

test("an active same-name migration with the wrong timestamp blocks even when an exact archive exists", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: ["20261016102200_create_users.sql"],
    archiveFiles: ["20261031090755_create_users.sql"],
  });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.counts.activeNameConflicts, 1);
});

test("extra archived files are surfaced but do not silently match remote history", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: ["20261031090755_create_users.sql"],
    archiveFiles: ["20261031105646_untracked_history.sql"],
  });
  assert.equal(result.status, "RECONCILED");
  assert.equal(result.counts.archivedUnmatched, 1);
});

test("malformed remote entries block reconciliation", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "bad", name: "bad" }],
    activeFiles: [],
  });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.invalidEntries.length, 1);
});

test("same filename in active and recovery archive is one source candidate", () => {
  const filename = "20261016102200_create_users.sql";
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: [filename],
    archiveFiles: [filename],
  });
  assert.equal(result.counts.recoverableByNameOnly, 1);
  assert.equal(result.counts.unresolvedRemote, 0);
  assert.equal(result.recoverableByName[0].source, "active");
  assert.equal(result.counts.activeLocalOnly, 0);
});

test("malformed SQL filenames fail closed instead of being silently ignored", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: ["create_users.sql"],
  });
  assert.equal(result.status, "BLOCKED");
  assert.deepEqual(result.invalidEntries, [{ source: "active", filename: "create_users.sql" }]);
});

test("an exact archived version and name is reported separately but still blocks without applied-SQL proof", () => {
  const result = auditMigrationHistory({
    remoteMigrations: [{ version: "20261031090755", name: "create_users" }],
    activeFiles: [],
    archiveFiles: ["20261031090755_create_users.sql"],
  });
  assert.equal(result.counts.exactArchiveMatches, 1);
  assert.equal(result.counts.recoverableByNameOnly, 0);
  assert.equal(result.status, "BLOCKED");
});
