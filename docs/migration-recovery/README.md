# Supabase migration-history recovery — RC106

Date: 27 November 2026

## Current status

**Status:** `RECONCILED_WITH_PENDING` — all 20 remote migrations have exact active source files; one newer local migration awaits approval.

The connected staging project's read-only migration ledger contains 20 applied entries. The application branch now contains all 20 exact version/name SQL files in `supabase/migrations/`, recovered from the original Supabase Postgres execution logs and the original PR #12 applied migration records.

- Remote applied migrations: **20**
- Exact version/name SQL files restored to the active migration directory: **20/20**
- Active-name/timestamp conflicts: **0**
- Unresolved remote migrations: **0**
- Additional local migration newer than the remote ledger: **1** — `20261126180500_bounded_rate_limit_retention.sql`
- That newer migration remains pending and has **not** been applied.
- Historical recovery archive: **35 files** — 20 log-backed exact sources, 14 older timestamp variants and one unmatched historical candidate.
- Archive Git blob SHA and byte-size verification: **35/35 exact matches** against the documentation branch Git tree and manifest.

This resolves the earlier 20-remote-versus-four-local source-history drift at repository level. It does not authorise applying the pending migration, deploying Edge Functions or changing production.

## How the SQL was recovered

The decisive workaround was querying the staging project's read-only `postgres_logs` stream for the original Supabase Management API requests. Each relevant log statement includes the submitted SQL body, the migration-history insert and transaction commit. The exact SQL body was extracted from the logged request, excluding the API wrapper and history-table bookkeeping.

All 20 remote versions now have a per-file log timestamp and recovery-evidence entry in [`manifest.json`](./manifest.json):

- 17 migrations executed on 31 October 2026, from `20261031090755` through `20261031192512`.
- Three RC22/RC31 migrations executed on 22 November 2026, versions `20261122180631`, `20261122181300` and `20261122191233`.

The two PR #12 migrations were also rechecked against their original 31 October Postgres execution logs. The PR's historical statement that they had been applied is now backed by the logged SQL bodies.

## Active migration directory

The application branch's active migration directory now contains these 20 exact remote version/name files:

1. `20261031090755_restrict_rls_auto_enable_function_execution.sql`
2. `20261031090818_create_rate_limit_table.sql`
3. `20261031090821_create_increment_rate_limit_rpc.sql`
4. `20261031090823_lockdown_rate_limit_permissions.sql`
5. `20261031090826_add_private_user_profiles_and_saved_chats.sql`
6. `20261031090829_harden_saved_conversations.sql`
7. `20261031090846_privacy_harden_rate_limit_identifiers.sql`
8. `20261031090848_add_age_category_to_profiles.sql`
9. `20261031090851_add_moderated_community_alerts.sql`
10. `20261031090852_add_answer_review_workflow.sql`
11. `20261031090902_guard_review_history_and_edit_drafts.sql`
12. `20261031090905_bound_saved_chat_quota.sql`
13. `20261031090907_require_eligible_age_on_signup.sql`
14. `20261031090909_add_global_ai_provider_budget.sql`
15. `20261031090916_add_shared_account_deletion_attempt_limit.sql`
16. `20261031192357_optimize_zakaria_rls_and_foreign_keys.sql`
17. `20261031192512_repair_zakaria_saved_source_validation.sql`
18. `20261122180631_zakaria_rc22_private_records_and_unapproved_drafts.sql`
19. `20261122181300_zakaria_rc22_draft_source_allowlist.sql`
20. `20261122191233_zakaria_rc31_optional_encrypted_staging_vault.sql`

The three stale local files with 16 October timestamps were removed from the active migration directory because the server ledger records their applied versions under the 31 October timestamps. Their original source copies remain in the historical archive. The pending 26 November bounded-retention migration remains as the sole local-only migration.

## RC98 migration-history preflight

The local-only preflight remains read-only. It reads a JSON snapshot of the remote migration ledger and filenames in the active/archive directories; it never connects to Supabase, executes SQL, repairs history or writes to a database.

The updated classification distinguishes future local migrations from historical drift:

- `RECONCILED`: all remote entries have exact active version/name files, with no pending local migration.
- `RECONCILED_WITH_PENDING`: remote history is aligned, and one or more newer local migrations await explicit approval.
- `BLOCKED`: missing/mismatched sources, duplicate versions, timestamp/name conflicts, malformed filenames or stale local-only migrations remain.

The 13 focused preflight scenarios passed in a local Node test harness. The current real project snapshot evaluates to:

| Check | Result |
|---|---:|
| Remote applied migrations | 20 |
| Exact active matches | 20 |
| Exact archive-only matches | 0 |
| Name-only recovery candidates needed | 0 |
| Unresolved remote entries | 0 |
| Version conflicts | 0 |
| Active name/timestamp conflicts | 0 |
| Local-only migrations | 1 |
| Newer pending migrations | 1 |
| Stale local-only migrations | 0 |
| Unmatched historical archive candidates | 1 |

Result: `RECONCILED_WITH_PENDING`.

Example usage from the repository root:

```bash
node scripts/rc98-migration-history-preflight.mjs \
  --remote-json /path/to/read-only-migration-list.json \
  --active-dir supabase/migrations \
  --archive-dir docs/migration-recovery/source-candidates
```

A non-zero exit is expected while any history blocker remains. The pending migration is deliberately not applied by this tool.

## Archive integrity verifier

`scripts/rc102-archive-integrity.mjs` recomputes Git blob SHA-1 over exact bytes, validates UTF-8 byte sizes, rejects missing/altered files, duplicate names and path traversal, and refuses manifests with an unrecognised archive classification.

The archive manifest was checked against the documentation branch Git tree: **35/35 files matched both Git blob SHA and byte size**. This includes all 20 log-recovered migration sources and the 15 older/unmatched historical candidates.

## Live staging catalogue and advisor evidence

Read-only catalogue checks confirm the current RC22/RC31 resulting objects:
- Personal records, review drafts and encrypted vault tables exist with RLS enabled.
- Owner-scoped authenticated policies reject anonymous JWTs; authenticated grants are SELECT/INSERT/DELETE only.
- Draft approval/publication/mosque-authorisation states are fixed to not requested/not published/not confirmed; source URLs are allowlisted to Zakaria domains.
- Encrypted vault envelopes require AES-256-GCM and PBKDF2-SHA256 (310,000 iterations), bounded base64 fields and a 4.2 MB maximum envelope.
- The `ensure_rls` event trigger is enabled; its SECURITY DEFINER function is owned by postgres and has EXECUTE only for postgres.

Fresh Advisor snapshot: three INFO findings for intentionally policy-free internal tables; nine RLS initplan performance warnings; one missing FK index on `zakaria_review_drafts.user_id`; twelve unused-index INFO notices. No policy, grant, index or schema changes were made in response.

## Why the pending migration remains unapplied

The restored 20 files are already represented in the staging migration ledger. The remaining `20261126180500_bounded_rate_limit_retention.sql` is newer than the latest remote migration and therefore correctly appears as pending. Applying it is a separate staging write and requires explicit approval. No `db push`, migration repair, reset, squash or schema write was run during this recovery.

## Safety boundary

No database migration was applied, no ledger row was repaired, no schema changed, no Edge Function was deployed, no Auth user was created, no provider request was made and no production action occurred during this recovery. The archive and active migration files are source-control changes only. Both application and documentation PRs remain drafts.
