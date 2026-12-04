#!/usr/bin/env bash
set -euo pipefail

: "${PGHOST:=localhost}"
: "${PGPORT:=5432}"
: "${PGUSER:=postgres}"
: "${PGDATABASE:=zakaria_core_test}"
export PGHOST PGPORT PGUSER PGDATABASE

# This runner is intentionally separate from the repository migration runner.
# It tests the reconstructed production-derived candidate, not supabase/migrations.
source "$(dirname "${BASH_SOURCE[0]}")/assert-disposable-local-postgres.sh"
zakaria_assert_disposable_pg_env
zakaria_confirm_disposable_pg_target

# Require a genuinely empty public schema and no pre-existing Supabase auth
# scaffold. This prevents accidental application over another test's objects.
public_tables="$(psql -X -A -t -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM pg_catalog.pg_tables WHERE schemaname = 'public';")"
auth_schema_count="$(psql -X -A -t -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM pg_catalog.pg_namespace WHERE nspname = 'auth';")"
if [[ "$public_tables" != "0" || "$auth_schema_count" != "0" ]]; then
  echo "REFUSED: candidate test requires an empty public schema and no existing auth schema." >&2
  exit 2
fi

echo "Preparing minimal Supabase-compatible roles and auth scaffold in disposable database: ${PGDATABASE}"
psql -v ON_ERROR_STOP=1 -X <<'SQL'
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  raw_user_meta_data jsonb
);
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
SQL

echo "Applying production-derived candidate baseline (not repository migrations)..."
psql -v ON_ERROR_STOP=1 -X -f docs/database-recovery/candidate-core-baseline.sql

echo "Running read-only catalog assertions..."
psql -v ON_ERROR_STOP=1 -X -f docs/database-recovery/verify-core-baseline.sql

echo "Running rollback-only behavioural smoke tests..."
psql -v ON_ERROR_STOP=1 -X -f docs/database-recovery/test-core-baseline.sql

echo "PASS: candidate baseline catalog and behavioural checks completed; smoke-test data rolled back."
