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
