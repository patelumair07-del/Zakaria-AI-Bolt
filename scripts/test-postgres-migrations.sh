#!/usr/bin/env bash
set -euo pipefail

: "${PGHOST:=localhost}"
: "${PGPORT:=5432}"
: "${PGUSER:=postgres}"
: "${PGDATABASE:=zakaria_test}"
export PGHOST PGPORT PGUSER PGDATABASE

# Fail closed before ANY SQL write. No PGHOSTADDR or URI/conninfo bypasses.
# shellcheck source=assert-disposable-local-postgres.sh
source "$(dirname "${BASH_SOURCE[0]}")/assert-disposable-local-postgres.sh"
zakaria_assert_disposable_pg_env
zakaria_confirm_disposable_pg_target

# Check the deployed account-HMAC contract and bounded cleanup assumptions
# before creating roles/schemas or applying any migration SQL.
node scripts/check-database-migration-compatibility.mjs

echo "Preparing minimal Supabase-compatible auth roles/schema in disposable PostgreSQL database: ${PGDATABASE}"
psql -v ON_ERROR_STOP=1 -X <<'SQL'
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY, raw_user_meta_data jsonb);
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
SQL

echo "Applying migrations in lexical order..."
for migration in supabase/migrations/*.sql; do
  echo "Applying ${migration}"
  psql -v ON_ERROR_STOP=1 -X -f "$migration"
done

echo "Running adversarial migration, RLS, source-metadata and rate-limit checks..."
psql -v ON_ERROR_STOP=1 -X -f scripts/postgres-migration-smoke.sql
echo "Running concurrent saved-chat quota test on disposable PostgreSQL..."
bash scripts/test-saved-chat-quota-race.sh
echo "PASS: PostgreSQL migration/RLS and concurrent quota smoke tests completed."
