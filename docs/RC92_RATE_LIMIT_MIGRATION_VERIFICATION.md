# RC92 — Isolated Rate-Limit Migration Verification

**Date:** 26 November 2026  
**Scope:** Static SQL migration validation in an isolated, in-memory PostgreSQL-compatible test database.  
**Status:** Targeted checks passed; this is not Supabase staging acceptance.

## Method

The following repository migrations were applied in order inside an ephemeral PGlite database running in an isolated Vercel Linux sandbox:

1. `20261016102200_create_rate_limit_table.sql`
2. `20261016102331_create_increment_rate_limit_rpc.sql`
3. `20261016102704_lockdown_rate_limit_permissions.sql`
4. `20261126180500_bounded_rate_limit_retention.sql`

The test database created `anon`, `authenticated` and `service_role` roles. The service role received the table privileges that Supabase normally supplies; the repository lockdown migration then applied its revocations and explicit function grant.

## Results

**7/7 initial targeted checks passed.**

| Check | Result |
|---|---|
| All four migrations apply in sequence | Pass |
| RPC remains SECURITY DEFINER with fixed `search_path=public` | Pass |
| Anon/authenticated lack table SELECT and RPC EXECUTE; service role retains RPC EXECUTE | Pass |
| Direct RPC calls under anon and authenticated roles are denied | Pass |
| Service role counter increments return 1 then 2 | Pass |
| Null/oversized identifiers and zero window timestamp are rejected | Pass |
| 600 stale rows are pruned 500 on first call and remaining 100 on second call | Pass |

The bounded-retention check confirms the per-call deletion cap: one invocation does not remove more than 500 stale rows.

## Expanded follow-up checks

A second, independent run against the same four repository migration files passed **6/6 additional checks**:

| Check | Result |
|---|---|
| RLS is enabled and no table policies exist | Pass |
| Anon/authenticated lack SELECT, INSERT, UPDATE, DELETE and TRUNCATE table privileges | Pass |
| Service role retains SELECT, INSERT, UPDATE and DELETE table privileges | Pass |
| Empty and 129-character identifiers are rejected; 1- and 128-character boundaries are accepted | Pass |
| Null, zero and negative window timestamps are rejected | Pass |
| Rows exactly at the 24-hour cutoff and newer are preserved | Pass |

**Combined isolated result: 13/13 targeted checks passed across the two runs.** The expanded run adds grant-boundary and retention-cutoff coverage; it does not add multi-session or real-service coverage.

## Limitations

- PGlite is an in-memory PostgreSQL-compatible runtime, not the actual Supabase-hosted PostgreSQL service.
- This does not prove behaviour under real concurrent Edge Function requests or multi-session database contention.
- It does not validate Supabase-specific project grants, RLS state, deployed RPC ownership, Edge Function integration, or migration ordering against an existing staging database.
- No staging or production database was connected to or modified.

## Remaining acceptance work

Before applying the migration anywhere:
- Run the migration against a dedicated isolated Supabase staging project.
- Verify actual table and function grants, ownership, RLS and service-role execution.
- Run multi-session concurrent increment tests and confirm no lost updates.
- Test failure behaviour when the rate-limit RPC is unavailable.
- Review retention backlog behaviour and decide whether scheduled cleanup is needed.

This evidence is limited to the SQL statements and role checks described above. It is not approval to apply the migration or release the application.

## RC96 superseding migration verification — 27 November 2026

**Important:** the earlier 13/13 result above applies to the previous migration revision, which allowed general text identifiers and used a 24-hour retention cutoff. That migration body was superseded after comparison with the live staging RPC. Do not treat the previous 13/13 result as verification of the current application candidate.

The current migration file is `20261126180500_bounded_rate_limit_retention.sql`, blob `fdd7b1619acb9f2f27268604118448119112bcf1` on application PR #22. It now preserves the live RPC's security and retention contract while allowing the new verified-account rate-limit path:

- Only `ip-hmac-v1:<64 lowercase hex>` and `account-hmac-v1:<64 lowercase hex>` identifiers are accepted. Raw IPs, account UUIDs, emails and arbitrary strings are rejected.
- Windows remain minute-aligned, non-negative and no more than one minute into the future.
- Cleanup retains the existing two-minute cutoff and removes no more than 500 stale rows per invocation.
- The function remains `SECURITY DEFINER`, uses the explicit `pg_catalog, public` search path, revokes execution from PUBLIC/anon/authenticated and grants execution only to `service_role`.

The tracked Edge Function HMACs the verified Supabase account UUID with the server-only service-role key using a domain-separated message and the `account-hmac-v1` prefix. The raw UUID is not sent to Postgres. The staging handler is source-parity checked against the reviewed handler and has a hard-coded provider-off switch.

### Current isolated PGlite result

The revised migration was applied to a fresh, ephemeral PGlite database with simulated `anon`, `authenticated` and `service_role` roles. **8/8 sequential checks passed**:

1. SECURITY DEFINER and pg_catalog-first search path retained.
2. Only service_role can execute the RPC.
3. Raw IP, UUID, email and arbitrary identifiers rejected.
4. Both HMAC namespaces accepted and counters increment atomically.
5. Negative, non-minute and far-future window timestamps rejected.
6. One call deletes exactly 500 of 600 stale rows.
7. The next call removes the remaining 100 while preserving the exact two-minute cutoff.
8. The supporting `window_start` index exists.

This is isolated PostgreSQL-compatible verification only. The live staging database still has not received the migration. Its migration history must be reconciled with repository history before any push, and real staging concurrency/permission/Edge Function acceptance remains outstanding.

