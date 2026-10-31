# v153: saved-chat reliability and deployed database repair

Base: `80b8e1b956ff4409b2668e5b9f2cc0c4044e8c65` on `zakaria-v152-preserve-active-study-session`.

## Changes applied to Supabase on 31 October 2026

Project `xuibdmkeuuildziobylk` already contained the Zakaria schema and two staging functions. No project was created.

1. Applied migration `20261031192357_optimize_zakaria_rls_and_foreign_keys`.
   - Replaced row-by-row `auth.uid()` calls with scalar subqueries in 15 policies.
   - Guarded every change against the inspected prior policy, roles and command to fail on unexpected drift.
   - Added foreign-key indexes on review-action reviewer, reviewer grantor and community-alert creator.
   - Compared all 16 policy definitions before/after, normalizing only the new scalar subquery: identical access predicates, roles, commands and permissiveness. All ten tables retain RLS.
   - A read-only authenticated EXPLAIN confirms an InitPlan and the existing saved-conversation ownership index.
2. Applied migration `20261031192512_repair_zakaria_saved_source_validation`.
   - The deployed trigger still had incorrect JSONB operator grouping and over-escaped source URL patterns. The older fix existed in GitHub but was absent from deployed migration history.
   - Reapplies the repository's corrected validator, retaining its input limits, source allowlist and revoked direct execution permissions.
   - Transaction-local fixtures invoke the actual trigger on a temporary table with the required trigger table name. Two valid source shapes pass; five invalid source shapes raise check violations. Fixtures contain synthetic text, no scripture quotations or user data, and are dropped before the migration completes.

The files in `supabase/migrations/` use the exact server-returned migration versions and SQL applied. Do not blindly push historical migrations to this existing project: older deployed migration timestamps differ from repository timestamps. Reconcile that historical mapping before a CLI push.

## Browser transport change

`live.ts` now explicitly cancels the response reader on abort/deadline, including a body that stalls after headers. Ignored HTTP-error bodies and declared oversized bodies are also cancelled. Existing response validation, privacy filtering and production no-demo-fallback policy remain in place.

Ten new real Vitest cases exercise stalled bodies, caller cancellation, cancellation after partial JSON, declared and actual byte limits, four HTTP errors, and successful cleanup. Network responses are mocked; no model was called.

The disposable PostgreSQL runner now applies each migration in one transaction, matching the Supabase migration boundary and making temporary fixtures and `SET LOCAL` effective.

## Verification

- Locked dependency installation succeeded without changing the lockfile.
- Vitest: **517/517 passed**, 24 test files (507 baseline plus 10 new).
- TypeScript semantic check passed.
- Vite production build passed; existing bundle-size warning remains (about 544 kB uncompressed JS).
- Production distribution audit passed: 9 files, one entrypoint, one stylesheet.
- PostgreSQL harness assertions: 15/15 passed; disposable database safety refusals: 4/4 passed.
- Live Supabase policy comparison and seven trigger fixtures passed as described above.
- Performance advisor no longer reports `auth_rls_initplan` or `unindexed_foreign_keys`. Remaining notices are unused indexes on the empty tables; these were retained.
- Security advisor has only three informational `rls_enabled_no_policy` notices for backend-only counter/budget tables. No permissive client policies were added to silence them.

Browser rendering and the full disposable PostgreSQL integration suite must be checked by PR CI. Local source tests and a successful build are not browser or end-to-end AI evidence.

## Remaining live-chat blocker

The deployed `zakaria-ai-chat-staging` is ACTIVE version 1 with JWT verification enabled, but its provider and optional classifier keys are deliberately replaced with empty strings. This checkpoint does not enable provider spending, deploy a frontend, or claim that live AI is working. Provider activation still requires a configured server secret, trusted ingress/rate-limit verification, an explicit model budget, and a successful end-to-end canary.

Supabase references: [RLS optimization](https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select), [foreign-key index advisor](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys), [backend-only RLS notice](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).
