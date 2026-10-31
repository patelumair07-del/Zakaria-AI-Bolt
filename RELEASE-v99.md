# Zakaria AI v99 — Global paid-provider spend guard
29 October 2026

**Private editable source release. Not a deployed website, verified production build, or public launch approval.**

## Changes since v98

- Added `supabase/migrations/20261029150000_add_global_ai_provider_budget.sql`: a server-only, row-locked atomic global counter with a fixed limit of **500 Groq-model attempts per UTC day** and bounded 7-day retention. The 501st request and later requests are denied. Public database roles cannot read/write the table or call the quota RPC.
- Updated `supabase/functions/zakaria-ai-chat/index.ts` so each paid chat generation reserves a global call after the local safety, topic and source-only branches, immediately before contacting Groq. SQL errors, missing migrations, missing service-role configuration and malformed RPC responses fail closed with HTTP 503; exhausted quota returns HTTP 429.
- Optional paid safeguarding classifier shares this same budget. On quota failure, the app uses its existing fixed, supportive response; it never sends the candidate message to the model.
- Added disposable PostgreSQL smoke checks for SQL privileges and the **500/501 saturation boundary**, plus 25 migration/source-contract checks and expanded direct Edge-handler mocks. Added offline/CI test integration and `docs/PRODUCTION-MODEL-BUDGET-v99.md` with deployment/rollback considerations.

## Verified in this environment

- Dependency-free offline tests: **256/256 suites, 105,004,566/105,004,566 assertions passed** in 116 runner processes. Large totals include pre-existing repeated numeric stress tests; not millions of independent religious/security evaluations.
- **168/168 actual Edge-handler checks with mocked HTTP, database and model**, including 28 newly added budget and safeguarding-quota checks.
- **25/25** v99 migration/source-contract checks passed. This is not a PostgreSQL execution.
- 18/18 release-config checks passed; 127 TS/TSX files passed transpile-only syntax checks; heuristic secret scan passed.
- npm offline install fails **ENOTCACHED** (`yallist@3.1.1`): real dependency installation, React/Vite production build, full semantic typecheck and Vitest/browser build checks remain **blocked**.
- No local PostgreSQL executable or hosted disposable test DB was available. The SQL quota transaction, real RLS and concurrent budget use are **not verified against a real Postgres database** here.
- No live Supabase→Groq, HTTPS staging, original Islamic source audit, scholarly review, safeguarding review, privacy/legal signoff or mosque endorsement was carried out.

## Required deployment order and rollback

1. On **disposable PostgreSQL**, run `bash scripts/test-postgres-migrations.sh` after approving its guardrails; preserve logs for RLS, 500/501 quota and concurrency checks. Review the new SQL by a database maintainer.
2. Back up/validate staging; deploy the new SQL migration **before** the matching new Edge Function. Doing the reverse intentionally results in HTTP 503 for model chat.
3. Verify HTTPS origin allowlist, trusted proxy IP headers, per-IP limiter, provider budget, cost alerts, and Groq account spending limits in an approved private staging project.
4. Execute CI build, compiled-browser journey, real staging provider canary, and actual usage/denial tests. **Do not make 500 paid test requests** on a real provider; use isolated test counters and reviewed staging facilities.
5. On rollback, first restore the previous Edge handler. The new quota table can safely remain for later cleanup rather than dropping live database objects casually.

## Planning estimates (not audited)

- Implementation: **94.4%** (v98: 94.1%).
- Production launch readiness: **55.5%** (v98: 55.0%). This small increase reflects a meaningful fail-closed cost control, but there is **no live deployment evidence**.

**Do not launch publicly because offline suites pass.**
