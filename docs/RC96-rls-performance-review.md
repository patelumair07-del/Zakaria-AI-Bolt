# RC96 — staging RLS performance review

## Scope

Candidate branch: `fix/rc96-staging-rls-performance-review`

Base: RC95 commit `736cdf8252798f24354a47765fe5b66c59befb32`.

This is a staging-only candidate. The migration has **not** been applied. No production schema, Edge Function, deployment, billing setting, or provider configuration was changed.

## Evidence driving the change

The live Supabase performance advisor reported:

- Nine `auth_rls_initplan` warnings across the three Zakaria owner-scoped tables.
- One unindexed foreign key: `zakaria_review_drafts.user_id`.

Live policy inspection confirmed exactly nine policies, all scoped to `authenticated`. The review-draft INSERT policy additionally requires:

- `approval_state = 'not_requested'`
- `publication_state = 'not_published'`
- `mosque_authorisation = 'not_confirmed'`

A read-only live preflight confirmed the exact expected policy-name/table/command set, no extra policies, authenticated-only roles, and all three initial-state restrictions. No rows were inserted or changed.

## Candidate changes

Migration: `supabase/migrations/20261128120000_optimize_zakaria_auth_jwt_rls_and_review_draft_index.sql`

- Wraps `auth.uid()` and `auth.jwt()` in scalar SELECTs so the planner can evaluate claims once per statement rather than once per row.
- Preserves owner equality and anonymous-user rejection.
- Preserves the three review-draft initial-state restrictions.
- Adds only `zakaria_review_drafts_user_id_idx` on `user_id`.
- Aborts unless the exact nine reviewed policy names, tables, commands, PERMISSIVE policy mode, authenticated-only roles, owner identifier, anonymous-claim denial, and default-false check are present.
- Requires the exact `zakaria_review_drafts_user_id_fkey` reference to `auth.users(id) ON DELETE CASCADE` before creating its supporting index.
- Checks for an index-name collision across the whole public schema, not only on the target table.
- Uses bounded lock and statement timeouts.
- Does not disable RLS, drop policies, broaden roles, or remove indexes.

Regression test: `scripts/rc96-rls-performance-migration.test.mjs`

## Verification performed

- Read back both committed files from GitHub and matched their local Git blob SHA-1 values exactly.
- Ran the RC96 Node test file with Node 24.22.3 on the connected Chromebook: **3 tests passed, 0 failed**.
- Ran RC95 and RC96 together through the repository's `node --experimental-strip-types --test scripts/*.test.mjs` command shape using the exact fetched source/test files: **7 tests passed, 0 failed**.
- Ran `node --check` on both test files: passed.
- Ran the exact policy-set comparison query against staging: 9 live policies, no missing expected policy, no unexpected policy.
- Confirmed authenticated-only roles, PERMISSIVE policy mode, review-draft initial-state guard, exact nine-policy set, expected auth.users foreign key, and absence of the target index through read-only live SQL.
- Confirmed the three user-data tables still contain zero rows and the RC96 migration is absent from the staging migration ledger.
- Re-read the Supabase performance advisor. It still reports the nine auth-initplan warnings and the missing FK index because the candidate migration remains unapplied.

## Not yet verified

- Full repository Vitest suite, typecheck, production build, and browser acceptance.
- GitHub Actions remains blocked before runner allocation by the account-level payment/spending-limit restriction. No billing changes were made.
- Two-account live Auth and bidirectional RLS acceptance remains pending supported disposable-account registration. Do not create rows directly in `auth.users` or bypass foreign keys.
- Migration DDL has not been executed against staging. Review and explicit approval are required before application.

## Safe next sequence

1. Use the now-online Desktop Commander device `penguin` for additional zero-cost local verification.
2. Obtain a complete candidate source checkout or an equivalent local file set, then run the full Vitest suite, typecheck, build, and browser acceptance. Git is not installed on the Chromebook and Deno/Chromium executables were not found, so these checks remain pending.
3. Complete the already-approved two-disposable-account acceptance through the supported Supabase Auth signup flow.
4. Recheck advisor findings and policy definitions.
5. Only then consider applying the RC96 migration to staging. Production remains out of scope.
