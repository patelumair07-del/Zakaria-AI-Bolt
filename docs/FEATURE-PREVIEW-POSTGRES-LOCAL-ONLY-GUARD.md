# Feature preview — disposable PostgreSQL runner is loopback-only

Date: 24 October 2026

## Why this change was needed

The migration test runner creates Supabase-compatible roles and schema, then applies every SQL migration. Before this change it required an explicit `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1` opt-in and a database name containing the delimited word `test`, but it would still accept a remote `PGHOST` if someone supplied both safeguards. That left room for a misconfigured command to target a remote database named `zakaria_test`.

## Before preview

```text
ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1
PGHOST=db.example.invalid
PGDATABASE=zakaria_test
bash scripts/test-postgres-migrations.sh

# Previous guardrails allowed the host to proceed as far as psql setup.
```

The opt-in and database name were useful safeguards, but did not constrain the destination host.

## Implementation

`scripts/test-postgres-migrations.sh` now permits only `localhost`, `127.0.0.1`, or `::1`. Any other `PGHOST` exits with status 2 before the first `psql` command. The CI workflow's PostgreSQL service is exposed on loopback, so its intended test path remains supported. Remote disposable databases must not use this destructive runner without a separately reviewed workflow.

`scripts/smoke-postgres-migration-harness.mjs` runs the guard itself with two unsafe configurations and asserts both exit before database setup:

- remote host plus opt-in plus `zakaria_test`;
- loopback host plus opt-in plus `production` database name.

## After preview

```text
ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1
PGHOST=db.example.invalid
PGDATABASE=zakaria_test
bash scripts/test-postgres-migrations.sh

# REFUSED: PGHOST='db.example.invalid' is not a loopback host...
# Exit status: 2. No psql command is run.
```

## Verification and limits

- PostgreSQL harness regression assertions: 13/13 passed.
- Dependency-free suite: 341/341 assertions across 19 suites passed.
- The guard was executed locally against unsafe environment configurations; actual PostgreSQL migrations were not run because PostgreSQL tooling is unavailable in this environment.
- This is a defense-in-depth guard, not proof that a local PostgreSQL database is disposable. Use only an empty test database.
