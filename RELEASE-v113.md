# Zakaria AI v113 — safer disposable PostgreSQL migration tests

**Canonical base:** `Zakaria-AI-v112-canonical-from-v111.zip`. **Date:** 29 October 2026. No parallel fork, feature deletion or extra top-level tabs.

## Changes

- Fixed a database test harness safety gap: `PGHOSTADDR` could override a safe-looking `PGHOST`, while libpq services or `PGDATABASE` connection URI/conninfo could select another host.
- Added shared `scripts/assert-disposable-local-postgres.sh`, sourced by **both** migration/RLS and concurrent saved-chat quota tests, so the guards cannot drift across runners.
- Requires opt-in, loopback `PGHOST`, plain test-delimited `PGDATABASE`, valid numeric port, and no connection routing via `PGHOSTADDR` / `PGSERVICE` / `PGSERVICEFILE`. Error handling avoids echoing a sensitive connection URI.
- Added an initial **read-only identity query** (`psql -X`) before any mutating SQL. It checks database name and allows loopback, Unix socket or private Docker bridge address (172.16/12); arbitrary public/private-other server addresses are refused. Migration invocations use `psql -X` to disable `.psqlrc` execution.
- Added `scripts/smoke-v113-postgres-connection-guards.mjs` with **45/45 mock checks**, and wired into `npm run verify:offline` / GitHub CI. Updated three inherited source contracts to reflect the shared implementation, without weakening their original assertions.
- Retained all seven main pages (Daily reflection, Your journey, Ask Zakaria AI, Explore, How it works, Community, Start here) and Zakaria-style branding. No changes to the model's Islamic-only scope, source policy, Claude's safeguarding or account deletion.

## Verification and limitations

- **272/272** dependency-free suites, **105,005,544/105,005,544** assertions (including approximately 105 million repeated/synthetic cases) and 132 child suite processes — see `zakaria-v113-full-offline.log`.
- **45/45** focused v113 tests passed; source and release checks reported in handoff logs.
- No real database available in this runtime; the identity-query behavior is tested with a fake `psql` executable, not a Supabase or PostgreSQL instance.
- Locked npm dependencies still unavailable from cache: no successful `npm ci`, full Vitest, semantic TypeScript typecheck, compiled React/Vite production build, live browser test or deployed staging site. Those are mandatory release blockers.
- The local-host and Docker-bridge heuristics are **guardrails, not proof of an isolated database**: local SSH tunnels or privately addressed remote containers remain possible. The operator must confirm a newly created, isolated disposable database.

## Next release gates

1. Run locked React/Vite/Vitest build on a network-enabled GitHub runner.
2. Run SQL migration/RLS and shared account-deletion limiter tests on disposable local PostgreSQL, reviewing the connected target before executing any write.
3. Test real Supabase sign-in AMR, session refresh, account-deletion cascade and data-retention copy.
4. Deploy a private HTTPS staging build at the exact Git commit; run Chromium, browser CORS, paid provider canary and technical staging evidence checks.
5. Review mosque facts, citations, safeguarding, accessibility, privacy and Deen content with authorised representatives and qualified scholars before any public launch.

## Internal planning, NOT certification

IP: **97.7%** (+0.1pp from v112). PLR: **55.5%** (unchanged; no real build/database/staging evidence). These percentages are subjective planning aids.

**Single source for next editor:** `Zakaria-AI-v113-canonical-from-v112.zip`. Include exact `Zakaria-AI-v112-to-v113.patch` when handing the project to Claude or another reviewer. Do not rebase on an older ZIP.
