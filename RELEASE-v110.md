# Zakaria AI v110 — shared account deletion attempt limiter

**Date:** 29 October 2026. **Canonical parent:** `Zakaria-AI-v109-canonical-from-v108.zip`, itself built on Claude's v108 merge. This is the next release on the **single canonical line**; no parallel fork.

## Implementation

The previous account deletion limiter was a JavaScript process-local `Map`. An instance restart, parallel deployment, or multiple Edge workers could reset its effective protection. The v110 `zakaria-account-delete` handler now uses an atomic `reserve_account_deletion_attempt(p_account_id uuid)` PostgreSQL RPC called **after Supabase Auth verifies the bearer user and before the body or recent-login checks**.

- Five attempts per verified account in a rolling window of ten minutes, counted from the first attempt. A sixth saturates at `6` and receives HTTP 429, across Edge instances. Attempts with malformed confirmation or stale recent-login proof also consume quota.
- **Fail-closed:** missing RPC/migration, DB error, RPC exception, null/invalid/ill-typed data → HTTP 503, no delete. The handler does not fall back to a local Map.
- Database table is restricted to `service_role`, has RLS enabled and no anon/authenticated read or execute grants. RPC uses a fixed search path, database clock, UUID account ID and an atomic UPSERT to serialise reservations. No password or IP stored.
- Counter rows cascade with the corresponding `auth.users` deletion. Older unsuccessful attempt rows are opportunistically purged on subsequent RPC traffic after one day; **there is no guaranteed one-day physical purge without a scheduled maintenance job**.
- Retains Claude's server-side confirmation, verified bearer, recent interactive login proof, strict CORS and the v109 privacy/retention wording.

## New source paths

- `supabase/migrations/20261029220000_add_shared_account_deletion_attempt_limit.sql`
- `scripts/smoke-v110-shared-deletion-limit.mjs` (76 explicit checks; real handler executed with mocked Auth and shared RPC state)
- Extended `scripts/postgres-migration-smoke.sql` with service-role privileges, attempts 1..6, separate accounts, window expiry and cascade tests (authentic PostgreSQL execution **not run here**)
- Updated older v106, Claude v108 and v109 mocking tests to require the new RPC without weakening their previous failure cases.
- Updated `scripts/verify-offline.mjs`, `package.json`, `.github/workflows/zakaria-ai-ci.yml`.

## Verified on local v110 tree

- Full dependency-free suite: **269/269 suites**, **105,005,374/105,005,374 assertions** (129 runner processes). Millions of these are repeated deterministic stress permutations, NOT independent security audits.
- New suite: **76/76**. Claude v108 delete hardening: **39/39**. v106 browser origin: **40/40**. v109 privacy/source provenance: **58/58**.
- Source syntax transpilation: **153 TypeScript/TSX files**, no syntax diagnostics. Strict typechecking of the complete React app has not passed.
- Release config: **18/18**. PostgreSQL test-harness source checks **15/15**. Secret scan and saved-chat DB source checks passed.
- `npm ci --offline` failed: `ENOTCACHED`, `yallist@3.1.1` absent. `npm run build` failed with missing React type/module dependencies. Not a successful build; no live site verified.
- No PostgreSQL `psql` available, no live Supabase project, no live Groq, no hosted staging or live account-deletion integration. Supabase JWT `amr` interactive-signin timestamps still need genuine staging validation.

## Required deployment order — STRICT

1. Keep app PRIVATE. Backup only using approved secure methods and identify its data retention policy. Configure a disposable test Supabase project first.
2. Apply `20261029220000_add_shared_account_deletion_attempt_limit.sql` **before** deploying v110 deletion handler. Check role grants and the service-role RPC return types (integer 1..6); do not expose the service key to the browser.
3. Run disposable PostgreSQL RLS/migration tests, including concurrent requests from separate connections, and confirm deleted users cascade counter rows. A separate scheduled purge for inactive undeleted accounts is needed to guarantee retention limits.
4. Deploy the v110 `zakaria-account-delete` Edge Function with JWT verification enabled and an exact HTTPS origin allowlist. Verify 5 per account/10 min, sixth denied, missing RPC fails closed, cross-instance behavior, stale reauth, refresh vs interactive `amr` behavior, request confirmation, invalid token, deletion cleanup, and no improper success copy.
5. Restore locked npm dependencies, run real `npm test`, `npm run typecheck`, `npm run build`, compiled browser tests, and staging canaries; obtain qualified safeguarding/Islamic reviews before any launch.

## Security/UX caveats

- Fixed start-at-first-attempt window is **not** a continuous sliding-window anti-abuse ceiling at a window boundary; acceptability must be reviewed.
- `Origin` restriction is not authentication and can be spoofed by a non-browser client; session step-up and role-limited RPC remain essential.
- Does not stop someone with a *stolen fresh interactive sign-in session*; stronger single-use step-up challenges would be preferable before public account deletion.
- Does not prove actual Supabase migration, role behaviour, concurrent SQL updates, Auth JWT `amr` claim shape, cloud retention or post-delete database cascade until staging testing.
- Masjid facts, visitor accessibility/parking and current times are unchanged and still require human confirmation.

## Progression (planning, not a certified score)

Implementation **97.4%** (+0.2 percentage points from v109 97.2%). Production launch readiness **55.5%** (unchanged). Genuine database tests, compiled React, live staging and independent reviews are still missing.

## Handoff

The archive `Zakaria-AI-v110-canonical-from-v109.zip` is the **only** source to use for v111, including when working with Claude. A content patch from canonical v109 is included separately. Do not apply the patch onto another fork or begin from v106/v107/v108.
