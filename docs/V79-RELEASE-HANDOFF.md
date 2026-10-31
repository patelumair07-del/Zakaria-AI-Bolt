# Zakaria AI v79 — release handoff

**Release type:** source-only. Do not treat this as an officially approved mosque companion, deployed service, or production release.

## Changed files

- `supabase/migrations/20261028170000_require_eligible_age_on_signup.sql` — new auth.users signup/update guard, profile restriction.
- `scripts/postgres-migration-smoke.sql`, `scripts/test-postgres-migrations.sh`, `scripts/test-saved-chat-quota-race.sh` — eligible fixture data and adversarial integration cases.
- `scripts/smoke-v79-server-age-gate.mjs` — dependency-free source safety checks.
- `scripts/audit-production-dist.mjs` and `scripts/smoke-v79-production-dist.mjs` — built-artifact guard and local fixture tests.
- `scripts/verify-offline.mjs`, `scripts/verify-release.mjs`, `package.json`, `.github/workflows/zakaria-ai-ci.yml` — run the new checks automatically and retain built output after passing the CI app job.
- `README.md` and `docs/PROJECT-PROGRESS-v79.md` — release notes and honest status.

## How a reviewer should validate

1. Extract the ZIP into a clean workspace (do not deploy yet).
2. `npm run verify:offline` — source/fixture checks without npm dependencies.
3. On network-enabled CI: `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, `npm run verify:dist`, `npm run smoke:browser`.
4. On **disposable local PostgreSQL only**: `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1` and `PGDATABASE=zakaria_test` plus local credentials, then `npm run test:migrations:postgres`.
5. Test sign-up, underage self-declaration, metadata mutation, password reset, cross-user privacy, chat limits and deletion on dedicated staging. Do not use real member data for tests.

## Hard limits

The SQL migration's syntax and intent were checked via source tests and PostgreSQL's CREATE TRIGGER documentation, but never executed here. This design is **self-attestation only**, not third-party age verification or guardian approval. The compiled-dist checker was tested with synthetic fixtures but **not** with the project’s actual built app. Overall implementation estimate 81.7%; production readiness stays 50.0%.
