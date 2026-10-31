# Zakaria AI v106 — Account deletion browser-origin hardening

**Date:** 29 October 2026  
**Status:** Editable development release, **NOT** ready for public launch or officially endorsed by Zakaria Masjid.

## Changes

- Preserves the seven main tabs **Daily reflection**, **Your journey**, **Ask Zakaria AI**, **Explore**, **How it works**, **Community**, **Start here ↗**, and the existing forest-green, cream/gold styling and logo.
- Removed wildcard `Access-Control-Allow-Origin: *` from the authenticated `zakaria-account-delete` Supabase Edge Function.
- Reuses the strict `evaluateChatOrigin` HTTPS allowlist from the paid AI chat endpoint, configured through the existing server-only `ZAKARIA_AI_ALLOWED_ORIGINS` environment variable. Missing or invalid configuration denies browser-origin requests with HTTP 403.
- Rejects unapproved browser Origins before reading the bearer token or performing authentication and deletion. Permitted requests still require Supabase Auth's `getUser(access_token)`, and only that user ID is passed to `auth.admin.deleteUser`. CORS is **not** authentication, and direct nonbrowser clients remain subject to JWT checks.
- Responses carry `Vary: Origin`, `Cache-Control: no-store`, `Pragma: no-cache` and `X-Content-Type-Options: nosniff`. Preflight on an approved origin returns HTTP 204 with its exact origin, never a wildcard.
- Added 40 executable mock-handler checks and a 12-check simulated staging preflight gate. The real staging gate sends **OPTIONS only** and never an account-deletion POST.
- Added checks to `verify:offline`, GitHub Actions, and `verify:staging`; tests run before any provider-cost canary. Updated `.env.example`, Supabase config comments, and README.

## Evidence and limits

- **Offline suites:** 265/265 passed, **105,005,065/105,005,065 assertions** (very large totals mostly repeated, generated stress cases from earlier versions).
- **v106 focused tests:** 52/52 passed (40 mocked account-deletion handler checks; 12 mocked safe staging-CORS gate checks).
- **Existing account deletion tests:** 8/8 source-safety and 5/5 privacy checks passed.
- **Code/security checks:** TypeScript/TSX syntax scan, heuristic secret scan and release configuration check passed. No claim of full project typecheck.
- **Build:** `npm ci --offline` fails on uncached `yallist@3.1.1`. The React/Vite production build is **not verified** here.
- **Not verified:** actual Supabase Auth and JWT verification, deployed CORS, data deletion, PostgreSQL RLS, full compiled browser behaviour, real chat and Islamic scholar review.

## Launch blockers

1. On an internet-connected Node.js 22 machine run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run verify:dist`; resolve all failures.
2. Configure `ZAKARIA_AI_ALLOWED_ORIGINS` as exact HTTPS URLs in Edge Function secrets; do not use a wildcard. Apply reviewed migrations before private deployment.
3. Run staged HTTPS checks including `node scripts/check-staging-account-delete-cors.mjs`; on staging, test real deletion and database cascades *using a disposable dedicated test account only*. Never use actual user accounts as test fixtures.
4. Complete live Groq, Supabase RLS/session isolation, accessibility and religious-content review; obtain mosque approval before representing the product as official.

## Progress

Implementation progress (IP): **97.0%**, estimated (+0.2pp from v105).  
Production launch readiness (PLR): **55.5%**, unchanged pending compiled and deployed evidence.

Neither percentage is independently audited; the numerical testing total is not a release-readiness measurement.
