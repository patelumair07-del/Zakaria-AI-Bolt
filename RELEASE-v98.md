# Zakaria AI v98 — Paid-chat browser origin restrictions and staging CORS verification
29 October 2026

**Private-review source release. Not a deployed site, religious endorsement or public launch authorisation.**

## Functional changes from v97

- Added `supabase/functions/_shared/chat-origin-policy.ts`. The unauthenticated **paid chat** Edge Function no longer uses wildcard `Access-Control-Allow-Origin: *`.
- Requires `ZAKARIA_AI_ALLOWED_ORIGINS` (comma-separated canonical HTTPS origins) **for browser Origin-bearing requests**. It rejects missing, malformed, wildcard, insecure and unlisted browser origins with HTTP 403 before the database rate limiter and any provider request. Allowed responses reflect only the exact configured Origin and include `Vary: Origin`.
- No-Origin server-side probes can continue through existing rate limits and safety controls; origin allowlisting is **not authentication**. The public read-only timetable endpoint retains its separate wildcard-CORS policy.
- Added `scripts/check-staging-chat-cors.mjs`, a real preflight-only private-staging CORS canary that needs the staging website domain and Supabase public configuration. It rejects any gateway/staging wildcard behaviour and does not consume provider tokens.
- Integrated the policy and staging checks into offline verification, CI, staging verification scripts and project documentation. See `docs/PRODUCTION-BROWSER-ORIGIN-GATE-v98.md`.

## Verified local checks

- Dependency-free offline verification: **255/255 suites** and **105,004,513/105,004,513 assertions passed** (115 worker executions). This includes many repeated numerical stress assertions and is *not* millions of independent security audits.
- **53/53** CORS helper/source checks passed.
- **17/17** staging preflight **mock** tests passed.
- **10** new checks ran against the mocked-but-actual compiled Edge handler, checking allowed/denied origins and denial before any upstream provider fetch; the Edge suite passed **140/140** total.
- **127** TypeScript/TSX files passed a syntax-only scan.
- `chat-origin-policy.ts` passed global `tsc` **strict semantic** checking independently; the full project typecheck was *not* completed.
- Secret-hygiene heuristic and 18 existing configuration gates passed.
- `npm ci --offline` is **blocked: ENOTCACHED** missing npm dependency tarballs. `npm run build` fails because React/Vite/Vitest package types cannot be resolved (plus dependent diagnostics). The project is **not a verified compiled React app** in this environment.

## Launch blockers (unchanged categories)

1. **Install locked dependencies on a network-enabled runner**; run real Vitest, full typecheck, production build, compiled dist integrity audit and browser smoke. Save CI job evidence.
2. Deploy privately and set the **correct HTTPS origins** as an Edge Function server variable, plus the exact proxy/rate-limit configuration proven safe under the target gateway. Run both real CORS preflight and real Supabase→Groq canaries.
3. Run disposable PostgreSQL migrations and real RLS/isolation tests. No hosted DB, Supabase project or credentials were accessed here.
4. Obtain independent Islamic source and scholarly review, safeguarding/children review, UK privacy review, and mosque approval/branding permission before public launch.

## Planning checkpoint (subjective estimates, not release audit)

- Implementation progress: **94.1%** (v97: 93.8%).
- Production launch readiness: **55.0%** (v97: 54.5%). This modest increase reflects an actual paid-chat source boundary, direct mocked Edge tests and preflight-only staging gate; **not** evidence of successful public deployment, auth, live provider, compiled UI, independent Islamic verification or production sign-off.

**Do not deploy publicly merely because the offline suites pass.**
