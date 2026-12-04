# Zakaria AI database baseline reconciliation

**Status:** investigation specification; not a migration; not approved for application  
**Evidence snapshot:** 4 December 2026  
**Repository branch used as source baseline:** `recovery/product-baseline-audit-20261130`  
**Source head inspected:** `8ce9d3f40af843b04c44b11af49dc445192ae6a5`  
**Purpose:** record verified production/development drift and define a safe, testable recovery path.

## 1. Executive decision

Do **not** replay the repository's 15 migration files against the current development database in filename order. The development migration history is not aligned with repository migration identifiers, and its deployed rate-limit RPC is newer than the repository's privacy-hardening migration.

Do **not** copy production wholesale into development or use production migration history as proof that the repository can reproduce production.

The safe target is a newly generated, reviewed migration sequence that recreates the required application schema from an empty disposable database, then proves compatibility with the current Edge Function contract. Only after that sequence passes should development restoration be considered.

No database mutation, deployment, secret change, billing change, merge, or production action was performed during this investigation.

## 2. Environment comparison

### Development

Read-only inspection found:

- One public application table: `rate_limit_windows`.
- One public application RPC: `increment_rate_limit(text, bigint)`.
- One active Edge Function: `zakaria-ai-chat-staging`.
- No public application triggers were returned.
- Four migration history entries, all with version identifiers different from the repository's migration filenames:
  - `20261127124759` — `20261016102200_create_rate_limit_table`
  - `20261127124811` — `20261016102331_create_increment_rate_limit_rpc`
  - `20261127124815` — `20261016102704_lockdown_rate_limit_permissions`
  - `20261127124817` — `20261126180500_bounded_rate_limit_retention`

The extra recorded development migration `20261126180500_bounded_rate_limit_retention` is not present in the repository migration directory.

The development `increment_rate_limit` function:
- Is owned by `postgres`.
- Is `SECURITY DEFINER`, volatile, with `search_path = pg_catalog, public`.
- Grants execute to `service_role`; the inspected ACL did not include `PUBLIC`, `anon`, or `authenticated`.
- Accepts both `ip-hmac-v1:<64 lowercase hex>` and `account-hmac-v1:<64 lowercase hex>`.
- Rejects invalid or unaligned/future rate-limit windows.
- Deletes at most 500 stale rows per invocation, retaining the two-minute horizon.
- Atomically upserts the request counter.

The deployed development Edge Function generates account-HMAC identifiers. The original repository version of `20261024170000_privacy_harden_rate_limit_identifiers.sql` accepted only `ip-hmac-v1:` and used unbounded stale-row cleanup, so replaying that version would break authenticated rate limiting and diverge from the deployed contract. On this recovery branch, that migration has now been revised to accept both `ip-hmac-v1:` and `account-hmac-v1:`, preserve valid HMAC rows, and delete at most 500 stale rows per invocation. This is a source-level correction only; it has not yet been executed against disposable PostgreSQL or any Supabase project.

### Production

Read-only inspection found 13 public application tables:

1. `account_deletion_attempt_windows`
2. `ai_provider_daily_budget`
3. `answer_review_actions`
4. `answer_review_edit_drafts`
5. `answer_review_proposals`
6. `answer_reviewers`
7. `community_alerts`
8. `rate_limit_windows`
9. `saved_conversations`
10. `user_profiles`
11. `zakaria_encrypted_vaults`
12. `zakaria_personal_records`
13. `zakaria_review_drafts`

All 13 have RLS enabled. All are owned by `postgres`. `FORCE ROW LEVEL SECURITY` is false on all 13; this must be documented as part of the owner/service-role threat model, not silently changed during recovery.

Production has 21 migration history records. Its migration identifiers differ from the repository filenames. Production's 21 names are:

- `restrict_rls_auto_enable_function_execution`
- `create_rate_limit_table`
- `create_increment_rate_limit_rpc`
- `lockdown_rate_limit_permissions`
- `add_private_user_profiles_and_saved_chats`
- `harden_saved_conversations`
- `privacy_harden_rate_limit_identifiers`
- `add_age_category_to_profiles`
- `add_moderated_community_alerts`
- `add_answer_review_workflow`
- `guard_review_history_and_edit_drafts`
- `bound_saved_chat_quota`
- `require_eligible_age_on_signup`
- `add_global_ai_provider_budget`
- `add_shared_account_deletion_attempt_limit`
- `optimize_zakaria_rls_and_foreign_keys`
- `repair_zakaria_saved_source_validation`
- `zakaria_rc22_private_records_and_unapproved_drafts`
- `zakaria_rc22_draft_source_allowlist`
- `zakaria_rc31_optional_encrypted_staging_vault`
- `bounded_rate_limit_retention`

The repository has 15 migration files. Fourteen have corresponding names in production history. Seven production history entries have no matching migration file in the current repository. The repository-only migration is `20261031105646_fix_saved_conversation_json_precedence.sql`; production has a later `repair_zakaria_saved_source_validation` entry and its live validation function contains the corrected JSONB key-subtraction expression. Treat these as overlapping implementation history, not two migrations to replay blindly.

GitHub code search and the GitHub path-specific commit history returned no copies of the seven production-only migration files. Their exact historical SQL has not been recovered from Git history.

## 3. Production database objects and safeguards

### Triggers

The live production schema contains these public-table triggers:

- `answer_review_actions_limit_submissions`
- `answer_review_actions_stamp_server_time`
- `answer_review_edit_drafts_limit_submissions`
- `answer_review_edit_drafts_stamp_server_time`
- `answer_review_proposals_limit_submissions`
- `community_alerts_set_updated_at`
- `saved_conversations_guard_quota`
- `saved_conversations_validate_and_touch_updated_at` (INSERT and UPDATE)
- `user_profiles_touch_updated_at`

The `auth.users` table has `zakaria_auth_signup_age_gate`, a BEFORE INSERT OR UPDATE OF `raw_user_meta_data` trigger invoking `zakaria_require_eligible_signup_category()`. It requires a supported age category and a non-empty display name; missing or malformed metadata is rejected.

### RLS event trigger

Production has an enabled event trigger `ensure_rls` invoking `public.rls_auto_enable()`.

Verified attributes:
- Owner: `postgres`.
- `SECURITY DEFINER`.
- Fixed search path: `pg_catalog`.
- Execute ACL: postgres only.
- Watches public table creation commands and enables RLS on newly created public tables.

Important limitation: the function catches all exceptions and emits a log message rather than re-raising. Therefore it is a helpful guardrail, not sufficient proof that every newly created table has RLS enabled. Migration tests must assert RLS state explicitly for each exposed table.

### Application functions

Production contains, among others:

- `increment_rate_limit(text, bigint)`
- `reserve_account_deletion_attempt(uuid)`
- `reserve_ai_provider_daily_call()`
- `enforce_saved_conversation_quota()`
- `validate_saved_conversation_and_touch_updated_at()`
- `zakaria_require_eligible_signup_category()`
- `enforce_answer_review_decision_limit()`
- `enforce_answer_review_edit_draft_limit()`
- `enforce_answer_review_submission_rate_limit()`
- `stamp_answer_review_event()`
- `community_alerts_touch_updated_at()`

The inspected privileged counter functions are `SECURITY DEFINER` with fixed `pg_catalog, public` search paths. `increment_rate_limit`, `reserve_account_deletion_attempt`, and `reserve_ai_provider_daily_call` have service-role execute grants. Keep all function ACLs explicit in the recovery target.

### Key behavioural contracts

- Saved conversations: maximum 20 rows per user, enforced by a trigger using a transaction-scoped advisory lock to avoid concurrent count/insert races.
- Saved conversation payload: JSON array; at most 100 messages; at most 250,000 bytes; strict message-field and source-provenance validation.
- Quran source metadata: restricted to the defined `alquran.cloud` retrieval contract and labelled retrieval-only, not religious verification.
- Hadith source metadata: restricted to the defined `sunnah.com` URL families and labelled retrieval-only, not religious verification.
- Provider daily budget: UTC-day counter saturates at 501; the caller must treat 501 as denied. Retention is limited to seven UTC days.
- Account deletion attempts: per-account rolling ten-minute window, counter saturates at six, with stale rows cleaned after one day.
- Rate limiting: accepts IP-HMAC and account-HMAC identifiers; bounded cleanup removes at most 500 stale rows per invocation.

These behaviours are database contracts and must be preserved by tests, not merely inferred from table existence.

## 4. Security and performance findings

### Confirmed good controls

- All 13 production public tables have RLS enabled.
- Private personal records, private review drafts and encrypted vault tables have owner-scoped policies.
- Review actions require an active reviewer; submitters cannot approve their own proposals.
- Draft edit submissions are limited to active reviewers and other users' proposals.
- Service-side counters have no user-facing RLS policies and are intended for privileged server-side calls.

### Findings requiring follow-up

1. **Three RLS-enabled tables have no policies:** `rate_limit_windows`, `ai_provider_daily_budget`, and `account_deletion_attempt_windows`. This is consistent with a service-role-only design, but recovery must verify table grants as well as function grants. Do not add broad policies to silence a linter.
2. **Nine RLS policy performance warnings** affect the private personal-record, review-draft and encrypted-vault policies. Supabase recommends wrapping stable auth calls such as `auth.uid()` in scalar subqueries such as `(select auth.uid())`. This is a performance optimisation, not a reason to weaken the predicates.
3. **One unindexed foreign key:** `zakaria_review_drafts.user_id`. Confirm expected query patterns and add a covering index in a reviewed migration if appropriate.
4. **Eleven unused-index warnings:** do not remove indexes solely from a short observation window. Check workload history and foreign-key/uniqueness requirements first.
5. **RLS event-trigger error swallowing:** the helper logs exceptions instead of failing DDL. Add explicit post-migration assertions; consider changing this behaviour only in a separately reviewed hardening migration.
6. **RLS is enabled but not forced:** table owners can bypass ordinary RLS unless they are constrained by another mechanism. Document trusted owner access and keep application roles away from owner credentials.

## 5. Migration reconciliation decisions

| Migration area | Decision |
|---|---|
| Initial rate-limit table/RPC/permissions | Reconstruct from repository migrations, then compare against live production and development definitions |
| Privacy-hardening rate-limit RPC | Recovery-branch migration now preserves both HMAC namespaces and bounded cleanup; verify against disposable PostgreSQL before considering any database restoration |
| Bounded rate-limit retention | Preserve the 500-row bounded cleanup behaviour; do not replace with an unbounded delete |
| Saved conversation validation | Use the corrected live function as the behavioural reference; avoid applying overlapping repair migrations twice |
| RLS auto-enable | Recover exact function and event-trigger definition; assert every target table's RLS state |
| RLS/index optimisation | Recover exact production constraints/indexes; review performance changes separately |
| Private records and unapproved drafts | Recover exact table definitions, constraints, grants and policies; do not infer from table names |
| Draft source allowlist | Recover exact allowlist and validate it against the current application contract |
| Optional encrypted staging vault | Recover exact schema and crypto assumptions; do not enable or populate it as part of generic schema restoration |
| Provider budget and deletion limits | Preserve saturating counters, retention windows, service-only grants and caller-side denial semantics |

No migration should be generated from a guessed historical filename or assumed timestamp. The new migration sequence should be authored as a fresh canonical baseline, with a provenance table mapping each recovered object to its live evidence and original source where available.

## 6. Disposable database acceptance matrix

The canonical migration package is not ready until it passes all of these checks in a disposable database:

### Installation and structure
- Apply the sequence from an empty database using the supported Supabase CLI workflow.
- Assert the exact expected table set, column types, nullability, defaults, primary keys, unique constraints, foreign keys and indexes.
- Assert every exposed public table has RLS enabled.
- Assert the `ensure_rls` event trigger and its function owner, search path and ACL.
- Assert every expected trigger exists with the correct event, timing and function.
- Assert no unexpected public trigger, policy or grant has been introduced.

### Privilege tests
- Anonymous role cannot read or mutate private tables.
- Authenticated user A cannot read or mutate user B's private rows.
- A normal authenticated user cannot execute service-only counter RPCs.
- Service role can execute only the intended service-side RPCs.
- Review submitters cannot approve their own submissions.
- Inactive, revoked or unprovisioned reviewers cannot write review actions/drafts.
- Direct PostgREST writes cannot bypass saved-message/source validation.

### Behaviour tests
- Rate limit accepts valid IP-HMAC and account-HMAC identifiers.
- Rate limit rejects raw identifiers, malformed HMACs, invalid windows and future windows.
- Concurrent increments remain atomic.
- Stale cleanup removes no more than 500 rows per invocation.
- Saved conversation limit remains 20 under concurrent insert attempts.
- Message count, payload size, role, content, status and source-provenance boundaries reject invalid payloads.
- Signup age gate rejects missing, malformed and unsupported metadata.
- Provider budget allows counts 1–500 and returns 501 as the denied/saturated state.
- Account deletion attempt counter resets after ten minutes and saturates at six.
- Review submission and decision limits are enforced under concurrent requests.

### Application integration
- Run the Edge Function against the disposable schema with a valid authenticated user.
- Verify the account-HMAC identifier produced by the Edge Function is accepted by the RPC.
- Verify invalid/anonymous JWTs are rejected by the function's manual authentication path.
- Verify rate-limit errors fail closed.
- Keep the AI provider disabled and assert the prototype/not-configured response; no provider key or paid API is required for this phase.
- Exercise saved conversations, profile writes, community alerts and reviewer workflows through the same client/API paths the app uses.
- Run the full existing application suite and real-browser acceptance on the exact commit being assessed.

## 7. Recovery order and stop conditions

1. Freeze the current production schema as read-only evidence.
2. Capture complete DDL for all 13 tables, constraints, indexes, policies, grants, functions, triggers and event triggers into a reviewed recovery manifest.
3. Recover missing historical SQL where available. Where unavailable, label the new migration as a reconstruction from live state; never pretend it is the original migration.
4. Build the canonical migrations in a separate recovery branch, not by rewriting the open product PR.
5. Run the complete acceptance matrix on a disposable database.
6. Review the migration diff and rollback/restore procedure.
7. Only then request explicit approval before touching the existing development project.

Stop if:
- The exact database project identity is uncertain.
- A migration would downgrade account-HMAC support.
- A private table's policy/grants cannot be reconstructed.
- A schema change requires paid infrastructure.
- The disposable database test environment cannot be created within the zero-spend constraint.
- The GitHub Actions runner remains unavailable; report infrastructure failure separately from code/test outcomes.

## 8. Current status

- Production inspection: read-only, 13 public tables, all RLS enabled.
- Development inspection: read-only, one public application table and four migration records.
- Repository inspection: 15 migration files.
- Production history: 21 migration records.
- Seven production-only migration definitions are not present in the current repository or its path-specific Git history.
- Original repository rate-limit migration incompatibility is corrected in the recovery branch: both HMAC namespaces are accepted, valid account-HMAC rows are preserved, and stale cleanup is capped at 500 rows per invocation.
- Canonical schema reconstruction: not yet implemented.
- Disposable database migration test: not run.
- Existing development database: unchanged.
- Production database: unchanged.
- PR #42: remains draft/open/unmerged; no merge or deployment performed.
- Latest CI attempts for recovery-branch head `47a6d5e` (run 717, CI `47319128433`; React build `47319128384`) failed with zero reported job steps and no retrievable job logs. The failures do not establish whether application or migration tests passed or failed; runner allocation remains unresolved.
- The rate-limit migration candidate now accepts both HMAC namespaces, preserves valid HMAC rows, and uses the live 500-row cleanup pattern. The static compatibility assertions were manually checked against the committed source and all five conditions matched; the actual Node script and PostgreSQL integration suite remain unexecuted.

**This document is a recovery specification only. It is not a launch-readiness certificate and must not be treated as permission to apply migrations.**
