# Supabase migration-history recovery — RC98

Date: 27 November 2026

## Status

This is a source-recovery archive and reconciliation aid. It is **not** an executable migration bundle and must not be pointed at staging or production.

Read-only inspection of the connected staging project returned 20 recorded migration versions. The current application branch contains four files under `supabase/migrations/`. The historical branch `zakaria-v158-privacy-navigation-release-qa` at commit `4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85` contains 15 SQL migration source files. Those 15 files have been copied byte-for-byte into `docs/migration-recovery/source-candidates/`, preserving their original names and Git blob identities. The exact source blob hashes and byte sizes are recorded in [`manifest.json`](./manifest.json); all 15 archived files were re-fetched and matched to their source blob SHA.

The historical branch tree was `1b19ea4cf189b49b882682123b041312a6c68fa5`. It is a source provenance point, not proof that every file's SQL was applied to the connected project.

## Recovered source candidates

Seventeen SQL source files are now archived: 15 from the v158 historical branch and two additional files recovered from the original database-repair PR #12. Sixteen candidate filenames correspond to remote ledger entries (14 from v158 plus two from PR #12). The PR #12 files have explicit historical documentation stating they were applied with the exact server-returned versions and SQL; their archived Git blob hashes are recorded in the manifest. This is strong provenance, but an independently exported applied-SQL artifact is still needed before claiming byte-for-byte equivalence with the live database.

The original fourteen v158 source files matching ledger entries are:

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

A fifteenth recovered file, `20261031105646_fix_saved_conversation_json_precedence.sql`, exists in the historical branch but has no matching entry in the current 20-row remote migration list. It is preserved as an unclassified historical candidate, not counted as an applied migration.

## Four remote migration entries without recovered SQL source

The current staging ledger includes these four names for which no matching SQL source has yet been recovered:

1. `restrict_rls_auto_enable_function_execution`
2. `optimize_zakaria_rls_and_foreign_keys`
3. `repair_zakaria_saved_source_validation`
4. `zakaria_rc22_private_records_and_unapproved_drafts`
5. `zakaria_rc22_draft_source_allowlist`
6. `zakaria_rc31_optional_encrypted_staging_vault`

The migration ledger supplies version and name, not the original SQL body. Do not reconstruct or reapply these from names, current schema, or assumptions.

## Why these files are archived outside supabase/migrations

The recovered source files use original version prefixes such as `20261016...` and `20261022...`; the remote staging ledger records the corresponding names under a re-stamped `20261031...` sequence. Name similarity does not prove byte-identical applied SQL. At least one historical file contains a comment stating that its workflow had not been applied to a hosted database. Therefore, copying these files into the active migration directory could create false pending migrations or replay DDL.

Keep the archive under `docs/migration-recovery/source-candidates/` until each source is reconciled against authoritative deployment records or a verified backup.

## Supabase CLI implications

Current Supabase CLI documentation confirms that `db pull` connects to the linked remote database, requires a running Docker-compatible daemon, creates a new migration snapshot, and can optionally insert a migration-history row. It is therefore not a purely local/read-only command in every mode. The current sandbox has no Supabase CLI or Deno installation, and no Docker-backed local Postgres was available; no command was run.

The CLI documentation also describes `supabase migration repair` as a way to insert or delete remote history rows without running the underlying SQL. That changes the ledger only; it does not recover or apply missing schema changes. It is **not** a fix for this project's missing SQL and must not be used to make the lists appear aligned.

The Supabase changelog dated 4 November 2026 says CLI v3 is local-by-default and confirms hosted changes. Existing projects keep their `config.toml`; the 23 November `config.jsonc` default applies to newly initialized projects. This does not remove the need to inspect the target and confirmation prompts carefully.

## Current schema-state evidence

A separate read-only catalog inventory found the three RC22/RC31-associated tables, their current constraints and owner-scoped policies, including the draft-source allowlist and encrypted-vault envelope restrictions. The current saved-conversation validation function contains the corrected JSONB source expression. However, the catalog still shows no `zakaria_review_drafts(user_id)` index, matching the earlier Performance Advisor warning. This confirms some current schema state, not which migration created it or the exact SQL applied. See [`RC98-CATALOG-INVENTORY.md`](./RC98-CATALOG-INVENTORY.md).

## Required reconciliation procedure

1. Obtain an authoritative SQL export / backup or deployment artifact for the exact staging project and relevant schema history. Do not use schema introspection as a substitute for historical migration bodies.
2. For each of the 20 remote ledger entries, record the exact remote version, name, source artifact, cryptographic hash, and whether the SQL is byte-identical, semantically equivalent, or unavailable. The two PR #12 sources are documented as applied in that PR, but keep them marked as historically attested rather than independently database-export verified.
3. Compare the 16 matching candidate files with authoritative SQL. Record differences; do not silently edit the archived originals.
4. Recover the four missing SQL bodies from trusted backups, deployment logs, archived PR artifacts, or the original migration authoring environment.
5. Identify whether the unlisted JSON-precedence candidate was applied outside the migration ledger or superseded by another migration.
6. Only after full reconciliation, design a forward-only baseline/repair plan. Review it, test it on an isolated disposable database, then obtain explicit staging approval before any staging write.
7. Never reset, squash, fake migration-history rows, or run `db push` merely to make local and remote version lists match.

## Safety boundary

No database writes, migration applications, schema changes, function deployments, account creation, provider calls, or production actions were performed during this recovery. The archive is documentation-only and does not alter `supabase/migrations/`. PR #12 recovery evidence: [Repair saved-chat source validation and stalled response handling](https://github.com/patelumair07-del/Zakaria-AI-Bolt/pull/12), source head `56b5c50e52a3287450f932de535cc92bdace1912`.

## Evidence references

- [`manifest.json`](./manifest.json) records the 15 archived files, their original Git blob SHA values, byte sizes and whether their names correspond to a live ledger entry.
- [`RC98-CATALOG-INVENTORY.md`](./RC98-CATALOG-INVENTORY.md) records the read-only current-schema evidence and unresolved mapping.

- Staging project migration ledger: read-only Supabase migration listing, 20 rows, versions from `20261031090755` through `20261122191233`.
- Source branch: `zakaria-v158-privacy-navigation-release-qa`, commit `4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85`.
- Source branch tree: `1b19ea4cf189b49b882682123b041312a6c68fa5`.
- Current app branch at audit start: `fix/rc88-vite-6.4.6-security`, with four active migration files.
