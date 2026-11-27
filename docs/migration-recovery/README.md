# Supabase migration-history recovery — RC101

Date: 27 November 2026

## Status

This is a historical source archive and read-only reconciliation record. It is **not** an executable migration bundle and must not be pointed at staging or production.

The connected staging project's read-only migration ledger contains 20 entries. The active application branch contains four migration files. Historical recovery has now located 17 SQL source candidates, with 16 names corresponding to remote entries. Two of those sources have exact version/name matches and explicit application attestation in original PR #12. Four remote entries still have no SQL source. Independently exported applied-SQL equivalence remains unverified for all 20 entries.

## Recovered source candidates

The 17 archived SQL files are preserved under `source-candidates/`, outside the active `supabase/migrations/` directory. Their exact Git blob identities and byte sizes are recorded in [`manifest.json`](./manifest.json).

- 15 files came from historical branch `zakaria-v158-privacy-navigation-release-qa`, commit `4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85`.
- Two additional files came from `zakaria-v153-database-chat-reliability`, commit `56b5c50e52a3287450f932de535cc92bdace1912`, and original PR #12. PR #12 explicitly says these two migrations were applied on 31 October 2026 with server-returned versions and SQL:
  - `20261031192357_optimize_zakaria_rls_and_foreign_keys.sql` — 11,879 bytes, blob `d048484c4d22ca26b9f95978ca51d220f895d79f`.
  - `20261031192512_repair_zakaria_saved_source_validation.sql` — 9,871 bytes, blob `3fe64a127e986bab28dd23d44d4cf0acbcfd34b7`.

All 17 archived files have been re-fetched from the documentation branch and their Git blob SHA values match the historical source blobs. RC102 added a local integrity verifier which recomputes Git's blob SHA-1 over the exact file bytes and validates UTF-8 byte sizes. The manifest originally recorded JavaScript character counts for seven files containing non-ASCII characters; those seven byte counts were corrected. The verified archive now passes 17/17 exact blob-hash and byte-size checks.

Sixteen filenames match remote migration names:
1. `create_rate_limit_table`
2. `create_increment_rate_limit_rpc`
3. `lockdown_rate_limit_permissions`
4. `add_private_user_profiles_and_saved_chats`
5. `harden_saved_conversations`
6. `privacy_harden_rate_limit_identifiers`
7. `add_age_category_to_profiles`
8. `add_moderated_community_alerts`
9. `add_answer_review_workflow`
10. `guard_review_history_and_edit_drafts`
11. `bound_saved_chat_quota`
12. `require_eligible_age_on_signup`
13. `add_global_ai_provider_budget`
14. `add_shared_account_deletion_attempt_limit`
15. `optimize_zakaria_rls_and_foreign_keys`
16. `repair_zakaria_saved_source_validation`

The seventeenth file, `20261031105646_fix_saved_conversation_json_precedence.sql`, has no matching entry in the current remote ledger and remains unclassified.

## Four remote migration entries still missing SQL source

1. `restrict_rls_auto_enable_function_execution`
2. `zakaria_rc22_private_records_and_unapproved_drafts`
3. `zakaria_rc22_draft_source_allowlist`
4. `zakaria_rc31_optional_encrypted_staging_vault`

The current schema inventory confirms that some related RC22/RC31 objects exist, but current schema state cannot reconstruct their historical SQL. See [`RC98-CATALOG-INVENTORY.md`](./RC98-CATALOG-INVENTORY.md).

## RC101 automated migration-history preflight

The application branch now contains:
- `scripts/rc102-archive-integrity.mjs`
- `scripts/rc102-archive-integrity.test.mjs`
- `scripts/rc98-migration-history-preflight.mjs`
- `scripts/rc98-migration-history-preflight.test.mjs`

This is a pure local comparison tool. It accepts a JSON snapshot of the remote migration ledger and scans the active and archive directories. It performs no network requests, SQL execution, migration repair or database writes. It fails closed on unresolved remote migrations, mismatched timestamps, version conflicts, duplicate versions, malformed filenames and untracked active migrations.

Against the 20-entry staging ledger and 17 recovered source filenames, the current result is:

| Result | Count |
|---|---:|
| Remote entries | 20 |
| Exact version/name matches in active migration directory | 0 |
| Exact version/name matches in archive | 2 |
| Name-only source candidates with different timestamp | 14 |
| Remote entries with no source candidate | 4 |
| Active local-only migration | 1 |
| Extra archived/unmatched historical file | 1 |

The two exact archive matches remain a blocker until an authoritative applied-SQL export or deployment artifact independently confirms the exact SQL body. PR #12 is strong historical attestation, not an independent database export. The tool therefore correctly returns `BLOCKED`.

The archive integrity verifier has 5 focused Node tests (5/5 passed), and the real archived SQL set passes 17/17 Git blob SHA and UTF-8 byte-size checks. The migration-history preflight has 11 focused Node tests; combined, both new tools pass 16/16 focused tests. The complete application test run passed 64 Vitest files (1,877 tests) and 107 Node tests; TypeScript typecheck and production build passed. The build's 10 release-transfer tests also passed, bundle credential-pattern audit checked 23 files, and initial JavaScript budget remained 294,993 bytes with 14 deferred chunks. Deno 2.9.6 was obtained in the isolated sandbox through its npm-distributed Linux binary (not added to project dependencies); both Edge Function entrypoints passed `deno check`, all four Edge Function source/transport files passed `deno lint`, the eight staging parity/security contract tests passed, and a new Deno-native transport suite passed 10/10 runtime tests covering rate counts, MIME/origin validation, translation metadata, account HMAC, bounded JSON, oversize/malformed bodies and cancellation.

Example usage from the repository root, using the captured read-only ledger snapshot:

```bash
node scripts/rc98-migration-history-preflight.mjs \
  --remote-json docs/migration-recovery/remote-ledger-20261127.json \
  --active-dir supabase/migrations \
  --archive-dir docs/migration-recovery/source-candidates
```

The snapshot contains only the 20 version/name pairs returned by the read-only Supabase migration-list call. It contains no SQL bodies, credentials or user data. It is a dated snapshot, not a live query.

A non-zero exit is expected while any reconciliation blocker remains. Do not change the exit condition to permit a deployment or migration push.

## Why recovered files remain outside supabase/migrations

Several historical source files use original timestamp prefixes different from the re-stamped versions in the live ledger. A filename/name match does not establish that the SQL applied to staging is byte-identical. Even the two PR #12 files, whose timestamps align exactly, require independent applied-SQL evidence before full equivalence is certified.

Copying historical candidates into the active migration directory could cause the migration runner to treat them as pending and replay DDL. Keep them archived until each remote entry has an authoritative source, matching applied version and verified SQL body.

## Supabase CLI implications

Current Supabase CLI documentation describes:
- `supabase migration list` as a timestamp/history comparison, not a SQL-body comparison.
- `supabase migration repair` as a change to migration-history records only; it does not apply or reconstruct SQL.
- `supabase db pull` as a remote-schema diff workflow that requires a Docker-compatible runtime and can optionally insert a migration-history row.

Therefore, do not use `migration repair`, `db pull`, `db push`, remote reset, squash or placeholder migration files as a shortcut. Obtain a trusted SQL export/backup or original deployment artifact first, compare each body and hash, then design a reviewed forward-only reconciliation plan. Any staging write requires separate explicit approval.

## Safety boundary

No migration was applied, no database ledger row was repaired, no schema changed, no Edge Function deployed, no user account created, no provider request made and no production action performed during this recovery. Both application and documentation PRs remain drafts. The archive is documentation-only.


## RC103 historical branch coverage (27 November 2026)

A fresh tree-level scan inspected all 21 currently listed `zakaria-v*` branches from v143 through v158 in the active repository, including both v153 branches and both v155 branches. No SQL files for the four remaining missing migration names were present in those trees. The v153 database-reliability branch is the source for the two PR #12 recoveries already archived. This scan reduces the likelihood that the missing files are simply present on another currently listed historical version branch; it does not prove the SQL was never authored elsewhere (for example, in a removed branch, an unlinked PR artifact, backup or deployment environment).


## RC104 Deno-native transport runtime tests

Application PR #22 adds `scripts/rc102-deno-edge-transport.test.ts`. It imports the production transport module directly and exercises it in Deno without a database, network request, provider credential or live service. All **10/10** tests pass, including an abort-during-stream test that verifies the unread body is cancelled. Deno lint now checks five files (four production Edge Function files plus this test); Deno check covers both function entrypoints and the test module.


## RC105 reproducible snapshot cross-check

The committed `remote-ledger-20261127.json` snapshot was compared against a fresh read-only `list_migrations` call on the connected staging project. Both contained 20 rows and matched in exact order, version and name (20/20). The documented preflight command was then run using that committed snapshot and the 17 archived filenames. It returned the expected fail-closed result: BLOCKED, with 2 exact archived version/name matches, 14 name-only candidates, 4 unresolved remote entries, 1 active local-only migration and 1 unmatched archived file.
