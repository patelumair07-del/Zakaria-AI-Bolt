# Feature preview — profile row-level security isolation

Date: 24 October 2026

## Before the change

The disposable PostgreSQL smoke test checked whether an authenticated user could see or update another user's saved conversation. It did not directly test the parallel `user_profiles` table under that same authenticated role. The profile policies existed in the migration source, but that specific isolation path was not exercised by the SQL integration test.

## Intended behaviour

**User A**
- Can read their own profile.
- Can update their own profile.
- Cannot read User B's profile through normal table queries.
- Cannot update User B's profile even if they attempt a direct database query rather than using the UI.

**User B**
- Their profile remains unchanged by User A's attempted update.

## After the change

`scripts/postgres-migration-smoke.sql` now switches to the `authenticated` role with User A's JWT subject, verifies that exactly one profile is visible, and attempts to update User B's profile. The test fails if User A sees more than their own profile or if the cross-user update affects any row. The existing saved-conversation isolation test remains in place.

The harness source test also asserts that these profile-read and profile-update checks remain present.

## Verification status

- PostgreSQL harness source assertions: 11/11 passed.
- Complete dependency-free verification suite: 337/337 assertions across 19 suites.
- TypeScript/TSX syntax scan: 73 files, zero syntax diagnostics.
- Heuristic secret-hygiene scan: passed.
- **Not run:** actual PostgreSQL migration/SQL execution. `psql`, Docker and Supabase CLI are unavailable in this environment. The SQL check must pass in CI or against a fresh disposable non-production database before claiming runtime RLS proof.
