# v99 — Paid AI provider daily quota (deployment requirement)

**Source review only — no PostgreSQL/staging deployment tested in this workspace.**

## Rationale

The per-IP 10/minute limiter cannot constrain total paid-model usage from many
client addresses or distributed scripts. The `reserve_ai_provider_daily_call()`
PostgreSQL RPC adds an independent **global quota of 500 attempted model calls
per UTC calendar day**, shared across all Edge Function instances. The
optional Groq safeguarding classifier also reserves a call. Direct, validated
Qur'an translations, numbered hadith lookups, fixed safeguarding replies,
privacy refusals, and unconfigured-provider errors do not use this budget.

**A request cap is not a cost cap**: prompt and completion tokens vary. The
project still needs Groq dashboard spend alerts, account-level provider limits,
manual monitoring, and reviewed usage forecasts. A 500/day ceiling is an
initial deliberately conservative policy, not a recommended capacity for
launch. Monitor real demand before adjusting. The 501st reservation and later
reservations return a saturated counter of 501 and cannot reach Groq.

## Ordered rollout (private staging only)

1. Review the SQL migration, quote/cost model and approved capacity with the
   maintainer. Back up before changing any deployed database.
2. Apply `supabase/migrations/20261029150000_add_global_ai_provider_budget.sql`
   **before** switching Edge code. If the RPC is absent, the new Edge release
   deliberately returns HTTP 503 for model calls.
3. Confirm table RLS is enabled; `anon` and `authenticated` cannot select,
   insert, update or execute the server-only RPC. Confirm `service_role` can.
4. Run the disposable PostgreSQL tests in GitHub Actions, including the 500th
   / 501st boundary, and save the **real** CI run logs.
5. Deploy the new Edge Function to an approved private environment. Test that
   a safe Deen question reaches the model only when the RPC succeeds; simulate
   quota exhaustion in a **disposable** database, not with a 500-call paid test.
6. Inspect provider usage, staging analytics (not private chat content) and
   logs for timeouts, model failure, daily resets, abusive traffic and errors.

## Boundary behaviours

- 1–500: one model attempt permitted per successful RPC reservation.
- 501+: HTTP 429; no paid chat request is sent. Count saturates at 501.
- SQL RPC unavailable/unexpected response: HTTP 503; no paid chat request.
- An unsuccessful Groq call still consumes a reservation to avoid refunds/races.
- The optional ambiguous-safeguarding classifier falls back to a fixed,
  supportive local message when the quota is unavailable or exhausted.
- This is not a rate limiter on Supabase gateway bandwidth, ordinary page hits,
  public script clients, or non-model external source APIs. Other protections
  must stay enabled.

## Evidence

- `scripts/smoke-v88-mocked-edge-routing.mjs`: true handler in a Node VM with
  mocked database and network, exercises quota last-allowed/exhausted/error
  and no upstream model calls on denial.
- `scripts/smoke-v99-provider-budget-gate.mjs`: migration and handler source
  contracts, independent of real SQL execution.
- `scripts/postgres-migration-smoke.sql`: test assertions that **must run on
  a disposable PostgreSQL** in network-enabled CI before launch.
- Network dependency installation, full React build and live Groq usage **not
  verified here**. Do not treat mock passes as a database deployment.
