# v113 — Disposable PostgreSQL test target safety

**Scope:** This protects **test tooling**, not the live Supabase/PostgreSQL account-deletion endpoint. The canonical source was v112; all seven main pages, existing branding, client privacy controls and Claude's merged safeguards remain unchanged.

## Why this matters

`test-postgres-migrations.sh` and `test-saved-chat-quota-race.sh` are destructive test programs. The old guards inspected `PGHOST` and required a test-like database name, but libpq supports **PGHOSTADDR** (overrides the hostname), service files, and database URI/keyword connection strings. These could redirect a destructive test even while the displayed `PGHOST` was localhost.

## Protections added

Both scripts now source **one shared fail-closed guard** (`scripts/assert-disposable-local-postgres.sh`) and stop before database writes unless:

1. Explicit `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1` is present.
2. `PGHOST` is `localhost`, `127.0.0.1` or `::1`; `PGHOSTADDR`, `PGSERVICE` and `PGSERVICEFILE` are absent.
3. `PGDATABASE` is a plain identifier containing `test` as a separated word (`zakaria_test`), not a URI, keyword/value connection string or an arbitrary production name; the TCP port is valid.
4. A **read-only** `psql -X` query checks that the actually connected database has the requested name and the reported server-side address is loopback, a local Unix socket, or the RFC1918 172.16/12 range used by Docker's private bridge (for GitHub Actions' local PostgreSQL service). An unapproved server-side address or query failure blocks execution.
5. Migration SQL `psql` executions now include `-X` to avoid `.psqlrc` startup commands.

The standalone concurrent-quota test uses exactly the same shared guard, even when invoked directly.

## Tests

`npm run smoke:v113-postgres-guards` executes 45 mock checks. They cover disallowed connection overrides, URI/conninfo injection, invalid ports, no preflight SQL writes, wrong databases, public server addresses, and a simulated local Docker bridge. The existing quota, migration harness and release-gate source contracts also verify the new shared-guard structure. The full `npm run verify:offline` includes this test.

## Important limitations

**These checks do not prove a DB is disposable.** A `localhost` listener could itself tunnel to a remote database, and a remote container could have a private network address. Never run these scripts against an existing, production, staging or shared database. Use a new local test container and unique credentials with no production connectivity. No real `psql`/PostgreSQL execution occurred in this session. Verify the true CI runner connection, Docker bridge addressing, migration/RLS behavior and dependent-record cleanup against an intentionally disposable database before claiming production readiness.

## CI order

Application checks, Vitest, dependency-backed build and browser tests must pass; disposable PostgreSQL migrations/RLS must pass; staging must be a real HTTPS deployment of the tested Git revision; only then may technical staging evidence pass. This is not religious, operational or public-launch approval.
