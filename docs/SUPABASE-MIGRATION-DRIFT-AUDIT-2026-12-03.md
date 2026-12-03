# Supabase migration drift audit — 3 December 2026

## Status

**Read-only audit only. No database writes, migration repairs, resets, pushes, pulls or deployments were performed.**

This audit compares the repository migration directory with the two connected Supabase projects. It is a point-in-time record and must be refreshed before any schema operation.

## Repository baseline

The branch `recovery/product-baseline-audit-20261130` contains 15 migration files:

1. `20261016102200_create_rate_limit_table.sql`
2. `20261016102331_create_increment_rate_limit_rpc.sql`
3. `20261016102704_lockdown_rate_limit_permissions.sql`
4. `20261022180000_add_private_user_profiles_and_saved_chats.sql`
5. `20261024160000_harden_saved_conversations.sql`
6. `20261024170000_privacy_harden_rate_limit_identifiers.sql`
7. `20261024190000_add_age_category_to_profiles.sql`
8. `20261025200000_add_moderated_community_alerts.sql`
9. `20261026110000_add_answer_review_workflow.sql`
10. `20261027180000_guard_review_history_and_edit_drafts.sql`
11. `20261027211000_bound_saved_chat_quota.sql`
12. `20261028170000_require_eligible_age_on_signup.sql`
13. `20261029150000_add_global_ai_provider_budget.sql`
14. `20261029220000_add_shared_account_deletion_attempt_limit.sql`
15. `20261031105646_fix_saved_conversation_json_precedence.sql`

## Connected development project

Project: `zakaria-ai-development-20261127`  
Project ref: `hpcxwnvcnsbcwpxkiivx`  
Region: `eu-west-1`

Observed migration history contains four entries:

- `20261127124759` — `20261016102200_create_rate_limit_table`
- `20261127124811` — `20261016102331_create_increment_rate_limit_rpc`
- `20261127124815` — `20261016102704_lockdown_rate_limit_permissions`
- `20261127124817` — `20261126180500_bounded_rate_limit_retention`

Observed public tables: only `rate_limit_windows`, with RLS enabled.

This does not match the repository baseline. In particular:
- The development history records only the first three repository migrations, with different history timestamps.
- It records a bounded-retention migration whose filename is not present in the repository migration directory.
- The repository contains later account, saved-chat, community-alert and answer-review migrations that are not recorded in development history.
- The repository's final saved-conversation JSON-precedence migration is also absent from the development history.

The remote migration history and current table list do not establish whether every omitted migration's effects are absent, partially present, or were applied outside migration tracking. A table-list inspection is not a full schema diff.

## Connected production project

Project ref: `xuibdmkeuuildziobylk`  
Region: `eu-west-1`

Observed production migration history contains 21 entries, including:
- The base rate-limit and account/review workflow migrations.
- Additional production history entries not represented by the repository's 15-file migration directory, including RLS optimisation, saved-source validation, RC22 private records/drafts, RC22 source allowlist, RC31 encrypted staging vault and bounded rate-limit retention.

Production currently has 13 public tables, including the answer-feedback tables and the separate Zakaria private-record/draft/vault tables. All listed public tables had RLS enabled in the read-only table summary.

This confirms production is not a safe migration baseline for the dedicated Islamic editorial workflow. Do not use it as a shortcut to repair development history.

## Decision

**Development project is not ready for a new migration to be applied.**

Do not:
- run `migration repair` based only on the migration names;
- run `db push` or `db reset --linked`;
- copy production migration history into development;
- infer missing schema from the public table list;
- apply the Islamic editorial tables until the baseline is reconciled.

Supabase documents that `migration repair` changes the migration tracking table only; it does not apply or revert SQL. The correct state must be established before changing history.

## Safe recovery sequence

1. Obtain a fresh full schema-only dump of the development project through the supported Supabase CLI workflow, with the project explicitly linked to `hpcxwnvcnsbcwpxkiivx`.
2. Compare the actual schema, functions, triggers, grants, RLS policies and extensions with the repository migrations and the current development history.
3. Identify the source and exact SQL of `20261126180500_bounded_rate_limit_retention`; determine whether it is intentionally development-only or should be represented in version control.
4. Produce a reviewed baseline/reconciliation plan. Do not edit remote migration history yet.
5. Rebuild and test the complete migration chain against a disposable local Supabase stack.
6. Only after explicit approval and a second project-identity check, consider a controlled migration-history repair or development-only schema operation.
7. Generate the dedicated Islamic editorial migration using `supabase migration new` after the baseline is clean, then test RLS with synthetic identities.
8. Keep production untouched.

## Relevant official guidance

Supabase's local development workflow explains that `db pull` can establish a remote schema baseline and that the generated migration must be reviewed before committing. Its migration-list reference explains that local files and remote history are compared by timestamp. Its migration troubleshooting guidance states that `migration repair` updates history only and does not execute SQL.

- https://supabase.com/docs/guides/local-development/cli-workflows
- https://supabase.com/docs/reference/cli/supabase-migration-list
- https://supabase.com/docs/guides/deployment/database-migrations

## Audit limitations

This inspection used project listings, migration-history listings and public-table summaries. It did not retrieve full DDL, RLS policy definitions, grants, trigger/function bodies or extension configuration. No claim is made that the development database is secure, reproducible or fully understood.
