# RC98 — read-only staging catalog inventory

Date: 27 November 2026  
Target: existing staging project only. No row data was selected.

## Why this exists

Six migration names in the staging ledger still lack their original SQL source. This catalog inventory records what can be verified about the current schema without pretending that current state reconstructs the historical migration body.

## Read-only findings

A catalog-only SQL query against `information_schema`, `pg_catalog`, and `pg_policies` returned:

- 13 public base tables; RLS is enabled on all 13.
- The RC22-associated tables `zakaria_personal_records` and `zakaria_review_drafts` exist.
- The RC31-associated table `zakaria_encrypted_vaults` exists.
- `zakaria_review_drafts` has the `zakaria_review_source_allowlist` constraint, restricting source URLs to HTTPS URLs on `zakariamasjid.org.uk` or `zakaria.org.uk`.
- `zakaria_review_drafts` has hard constraints requiring `approval_state='not_requested'`, `publication_state='not_published'`, and `mosque_authorisation='not_confirmed'`.
- `zakaria_personal_records` restricts `record_key` to six named application keys and limits its versioned JSON payload to 30,000 bytes.
- `zakaria_encrypted_vaults` constrains its envelope to AES-256-GCM, PBKDF2-SHA256 with 310,000 iterations, a single `primary` slot, bounded Base64 fields and a 4.2 MB JSON envelope ceiling.
- Owner-scoped RLS policies are present for the three RC22/RC31 tables.
- The current `public.validate_saved_conversation_and_touch_updated_at()` function uses the corrected parenthesized JSONB expression `(item -> 'source') - ARRAY[...]`, has `search_path=pg_catalog, public`, and does not contain the earlier unparenthesized expression.
- The current catalog still has no `zakaria_review_drafts(user_id)` index; this matches the earlier Performance Advisor missing-FK-index warning and needs a separate workload-aware review.

## Mapping to unresolved migration SQL

| Missing SQL source in repo | Current-state evidence | Conclusion |
|---|---|---|
| `zakaria_rc22_private_records_and_unapproved_drafts` | Personal records and review drafts tables, constraints and owner policies exist | Related schema state is present; original migration SQL remains missing |
| `zakaria_rc22_draft_source_allowlist` | `zakaria_review_source_allowlist` constraint exists | Constraint state is present; original SQL remains missing |
| `zakaria_rc31_optional_encrypted_staging_vault` | Encrypted vault table, strict envelope constraint and owner policies exist | Related schema state is present; original migration SQL remains missing |
| `repair_zakaria_saved_source_validation` | Current saved-conversation validation function contains the corrected expression | Corrected current function state is present; exact migration body remains missing |
| `optimize_zakaria_rls_and_foreign_keys` | Earlier advisor identified one missing FK index on `zakaria_review_drafts.user_id` | Do not assume every intended optimization was applied; inspect exact index/constraint intent |
| `restrict_rls_auto_enable_function_execution` | No definitive mapping established by this inventory | Remains unresolved |

## What this does not prove

- It does not prove which migration created any current object.
- It does not prove that current SQL is byte-identical to the SQL originally applied.
- It does not establish the historical order or intermediate states.
- It does not recover the missing six SQL files.
- It does not authorize any schema or migration-history changes.

## Safe next step

Obtain a trusted SQL backup or deployment artifact for the exact staging project. Compare its schema and object definitions against the current catalog and archived candidates. Keep the active migration directory unchanged until a complete forward-only reconciliation has been reviewed and separately authorized.

The query was read-only and returned schema metadata only. No application tables were read for user records and no database state was changed.


## RC99 — exact remote ledger snapshot and reconciliation guard

A fresh read-only Supabase migration-list call on 27 November 2026 returned **20 remote migration versions**. The repository's active `supabase/migrations/` directory still contains only four files. This is a migration-history gap, not permission to manufacture placeholder migrations or repair the ledger.

| Remote version | Remote migration name | Source status |
|---|---|---|
| `20261031090755` | `restrict_rls_auto_enable_function_execution` | SQL missing |
| `20261031090818` | `create_rate_limit_table` | Archived candidate available; not proven applied-equivalent |
| `20261031090821` | `create_increment_rate_limit_rpc` | Archived candidate available; not proven applied-equivalent |
| `20261031090823` | `lockdown_rate_limit_permissions` | Archived candidate available; not proven applied-equivalent |
| `20261031090826` | `add_private_user_profiles_and_saved_chats` | Archived candidate available; not proven applied-equivalent |
| `20261031090829` | `harden_saved_conversations` | Archived candidate available; not proven applied-equivalent |
| `20261031090846` | `privacy_harden_rate_limit_identifiers` | Archived candidate available; not proven applied-equivalent |
| `20261031090848` | `add_age_category_to_profiles` | Archived candidate available; not proven applied-equivalent |
| `20261031090851` | `add_moderated_community_alerts` | Archived candidate available; not proven applied-equivalent |
| `20261031090852` | `add_answer_review_workflow` | Archived candidate available; not proven applied-equivalent |
| `20261031090902` | `guard_review_history_and_edit_drafts` | Archived candidate available; not proven applied-equivalent |
| `20261031090905` | `bound_saved_chat_quota` | Archived candidate available; not proven applied-equivalent |
| `20261031090907` | `require_eligible_age_on_signup` | Archived candidate available; not proven applied-equivalent |
| `20261031090909` | `add_global_ai_provider_budget` | Archived candidate available; not proven applied-equivalent |
| `20261031090916` | `add_shared_account_deletion_attempt_limit` | Archived candidate available; not proven applied-equivalent |
| `20261031192357` | `optimize_zakaria_rls_and_foreign_keys` | SQL missing |
| `20261031192512` | `repair_zakaria_saved_source_validation` | SQL missing |
| `20261122180631` | `zakaria_rc22_private_records_and_unapproved_drafts` | SQL missing |
| `20261122181300` | `zakaria_rc22_draft_source_allowlist` | SQL missing |
| `20261122191233` | `zakaria_rc31_optional_encrypted_staging_vault` | SQL missing |

The four active repository migration files are the three rate-limit migrations above plus the newer bounded-retention migration. The 15 archived historical candidates are retained outside the active migration directory. **Exact applied-SQL equivalence remains 0/20**; 14 archived candidate filenames match remote names, but names and current schema state do not establish identical SQL.

### Reconciliation guardrails confirmed against current Supabase CLI documentation

- `supabase migration list` compares local and remote migration timestamps; it does not compare SQL bodies.
- `supabase migration repair` changes migration-history records. It does not reconstruct or apply the missing SQL.
- `supabase db pull` requires a Docker-compatible runtime for its remote-schema diff workflow and can optionally add a row to remote migration history. It is not a harmless metadata-only operation.
- Therefore, do not run `migration repair`, `db pull`, `db push`, or any migration command against the linked project as a shortcut. First recover the original SQL or a trusted database backup, produce a reviewed baseline/reconciliation plan, and obtain explicit staging authorization.

### Additional recovery search

A new GitHub search pass queried the active repository and the older repository for the six exact missing migration names, and enumerated historical `zakaria-v*` branches through v158. The code-search pass returned no matching source files for those exact names. This does not prove the SQL never existed: branch-specific code search is not a complete archive search. The 15 verified v158 candidates remain the only recovered source archive currently established.

No database write, migration command, deployment, branch reset, or migration-ledger repair was performed in this pass.


## RC100 — two migration sources recovered from the original database-repair PR

A targeted historical PR search found **PR #12, “Repair saved-chat source validation and stalled response handling”**, on branch `zakaria-v153-database-chat-reliability`, head `56b5c50e52a3287450f932de535cc92bdace1912`. Its recorded diff contains the exact two migration files that were absent from the v158 candidate archive:

1. `20261031192357_optimize_zakaria_rls_and_foreign_keys.sql`
   - Source blob SHA: `d048484c4d22ca26b9f95978ca51d220f895d79f`
   - 11,879 bytes
   - The PR description says it was applied on 31 October 2026 and describes guarded policy rewrites plus three FK indexes.
2. `20261031192512_repair_zakaria_saved_source_validation.sql`
   - Source blob SHA: `3fe64a127e986bab28dd23d44d4cf0acbcfd34b7`
   - 9,871 bytes
   - The PR description says it was applied on 31 October 2026 and describes the saved-conversation source validator repair plus transaction-local synthetic trigger fixtures.

Both exact Git blobs were fetched from the PR head and archived outside the active migration directory under `source-candidates/`. Their original blob hashes and byte sizes were added to `manifest.json`, and the archive copies were created as separate commits on the documentation branch.

### Updated recovery accounting

- Historical candidate files archived: **17** (15 original v158 candidates + 2 recovered from PR #12).
- Candidate filenames matching remote migration ledger entries: **16/20**.
- Remote migration entries still lacking original SQL source: **4/20**:
  - `restrict_rls_auto_enable_function_execution`
  - `zakaria_rc22_private_records_and_unapproved_drafts`
  - `zakaria_rc22_draft_source_allowlist`
  - `zakaria_rc31_optional_encrypted_staging_vault`
- PR #12 explicitly records the two recovered migrations as applied using the exact server-returned versions and SQL. This is strong historical provenance, but it is still repository/PR evidence rather than an independently exported applied-SQL artifact from the database. Therefore the conservative **independently proven applied-SQL equivalence count remains 0/20** until a trusted deployment artifact or backup confirms the actual applied bodies.

The PR diff also records that its optimization migration added indexes on `answer_review_actions(reviewer_id)`, `answer_reviewers(granted_by)`, and `community_alerts(created_by)`. It does not resolve the separate current warning for `zakaria_review_drafts(user_id)`, which belongs to the later RC22 review-drafts schema and must be assessed independently.

### Provenance and safety

- PR: [#12 — Repair saved-chat source validation and stalled response handling](https://github.com/patelumair07-del/Zakaria-AI-Bolt/pull/12)
- Source branch: `zakaria-v153-database-chat-reliability`
- Source commit: `56b5c50e52a3287450f932de535cc92bdace1912`
- Archive copies remain in `docs/migration-recovery/source-candidates/`, not `supabase/migrations/`.

No migration was run, no remote schema was changed, and no migration ledger record was edited during this recovery.


## RC101 — superseding migration-source accounting (27 November 2026)

The earlier RC99 table above predates the PR #12 source recovery and is superseded by the current archive manifest and `README.md`.

- 20 remote migration ledger entries.
- 17 archived SQL source files, all 17 re-fetched and verified against the source Git blob SHA and recorded byte size.
- 16/20 remote names have source candidates.
- Two archived candidates have exact version/name matches and explicit historical applied attestations in PR #12.
- Fourteen candidates match by name only and carry a different timestamp prefix.
- Four remote SQL bodies remain unrecovered: `restrict_rls_auto_enable_function_execution`, `zakaria_rc22_private_records_and_unapproved_drafts`, `zakaria_rc22_draft_source_allowlist`, `zakaria_rc31_optional_encrypted_staging_vault`.
- Independently exported applied-SQL equivalence remains **0/20**. The two PR #12 attestations are not a substitute for a trusted database export or deployment artifact.

The fail-closed local preflight on the application branch reports: active exact matches 0; archived exact version/name matches 2; name-only candidates 14; unresolved remote entries 4; active local-only migration 1; extra archived/unmatched candidate 1. It correctly returns `BLOCKED`.

Verification: 64 Vitest files / 1,877 tests, 107 Node tests, TypeScript typecheck and production build passed. The build's 10 release-transfer tests passed, bundle credential-pattern audit checked 23 files, and initial JavaScript budget remained 294,993 bytes with 14 deferred chunks.

No remote migration command, ledger repair, schema write, deployment, or production action occurred. Keep all recovered sources outside `supabase/migrations/` until applied SQL is independently verified and a forward-only reconciliation plan is approved.


## RC105 — read-only catalogue verification of RC22 / RC31 state (27 November 2026)

A fresh read-only query against staging `xuibdmkeuuildziobylk` confirms the current resulting database objects and their access boundaries. This verifies live state, not the historical SQL body that created them.

### RC22 personal records and review drafts

- `public.zakaria_personal_records` and `public.zakaria_review_drafts` both exist with RLS enabled.
- Both tables have owner-scoped SELECT, INSERT and DELETE policies for `authenticated`, requiring `auth.uid() = user_id` and rejecting JWTs marked anonymous.
- Authenticated table grants are SELECT, INSERT and DELETE only; no UPDATE grant was returned.
- Personal records enforce a fixed allowlist of six record keys, JSON object payload version 1, a 30,000-byte payload limit, unique (user_id, record_key), and cascading auth-user FK.
- Review drafts enforce category/title/body bounds, an allowlisted official Zakaria domain source URL, and fixed values `not_requested`, `not_published`, `not_confirmed` for approval/publication/mosque authorisation. The RLS INSERT check also enforces those three values.
- Review drafts have no policy or grant to publish or approve mosque notices.

### RC31 encrypted staging vault

- `public.zakaria_encrypted_vaults` exists with RLS enabled and owner-scoped SELECT, INSERT and DELETE policies that reject anonymous users.
- Authenticated grants are SELECT, INSERT and DELETE only; no UPDATE grant was returned. A unique (user_id, slot) key and a fixed `primary` slot support insert-once semantics.
- Envelope constraint requires AES-256-GCM, PBKDF2-SHA256, 310,000 iterations, base64-shaped salt/IV/payload, and a 4.2 MB maximum JSON envelope. It stores an encrypted envelope rather than plaintext app records.
- The current table contains zero rows in staging.

### Missing RLS event-trigger migration

- Event trigger `ensure_rls` is enabled for `ddl_command_end` and points to `public.rls_auto_enable()`.
- The function is SECURITY DEFINER, owned by postgres, and has a pg_catalog-only search path.
- Its ACL is `{postgres=X/postgres}`; direct EXECUTE privilege checks for PUBLIC, anon, authenticated and service_role all return false.
- This is strong live evidence that the intended restricted-execution state is present. It is not the original migration source or a record of the exact command sequence used to achieve it.

### Interpretation and boundary

All four previously unrecovered migration names now have their corresponding current database objects/behaviour identified:
1. `restrict_rls_auto_enable_function_execution` — restricted function ACL confirmed.
2. `zakaria_rc22_private_records_and_unapproved_drafts` — private personal-record and non-publishable draft schema/policies confirmed.
3. `zakaria_rc22_draft_source_allowlist` — official Zakaria domain source constraint confirmed.
4. `zakaria_rc31_optional_encrypted_staging_vault` — encrypted vault table, envelope checks and owner policies confirmed.

This materially narrows the risk assessment, but **does not recover any of the four original SQL files**. The migration ledger remains 20/20, while the source archive still has only 17 files and independently exported applied-SQL equivalence remains 0/20. Do not fabricate historical SQL from current catalog definitions, do not insert guessed files into `supabase/migrations/`, and do not push or repair the ledger. Obtain original migration artifacts or a trusted deployment/export record before a reviewed reconciliation.


### RC105 Supabase Advisor snapshot

Read-only Security and Performance Advisor results at 2026-11-27 14:35 UTC:
- Security: three INFO findings for policy-free internal tables `account_deletion_attempt_windows`, `ai_provider_daily_budget` and `rate_limit_windows`. All three are intentionally internal, RLS-enabled and have no public policies.
- Performance: nine `auth_rls_initplan` warnings across the three RC22/RC31 owner-policy tables, one missing covering index on `zakaria_review_drafts.user_id`, and twelve unused-index INFO notices.
- These are performance follow-ups, not evidence of a public data exposure. No policies, grants, indexes or schema were changed in response. Any optimisation must wait for migration-history reconciliation and a reviewed forward-only migration.


## RC106 — complete server-log migration recovery (27 November 2026)

The prior RC99/RC101/RC105 missing-source tables are superseded by the RC106 recovery record in `README.md`.

- All **20/20** remote migration SQL bodies have now been recovered from Supabase staging `postgres_logs` execution records. The two RC12/PR12 sources were independently rechecked against their 31 October log statements; RC22 and RC31 sources were recovered from 22 November log statements.
- The log entries include the submitted SQL body and migration-history transaction wrapper/commit. The extracted files preserve the submitted SQL body only, not the history bookkeeping.
- All 20 files have exact remote version/name prefixes and were restored into the active application branch's `supabase/migrations/` directory.
- All 20 active Git blob SHA values match the log-backed archive manifest entries (20/20).
- The three stale 16 October rate-limit migration filenames were removed from the active directory; their historical source candidates remain in the documentation archive.
- Active migration directory now contains 20 exact remote migrations plus one newer pending migration: `20261126180500_bounded_rate_limit_retention.sql`. It remains unapplied.
- Archive contains 35 SQL files: 20 exact log-backed remote sources, 14 older timestamp variants and one unmatched historical candidate. Git tree SHA and byte-size comparison: 35/35 exact.
- The revised local preflight classifies the state as `RECONCILED_WITH_PENDING`: 20 remote, 20 exact active matches, zero unresolved entries, zero version conflicts, zero active name/timestamp conflicts, one newer pending migration and zero stale local-only migrations.
- The updated preflight logic passed 13/13 focused scenarios in a local Node harness. The archive integrity verifier passed 6/6 focused tests in a local Node harness.

This resolves the previous repository migration-history drift. It does not authorise applying the one pending migration or deploying staging functions. No Supabase writes, migration repair, deployment, provider request, user creation, PR merge or production action occurred.
