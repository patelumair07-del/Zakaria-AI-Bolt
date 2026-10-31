# Zakaria AI v111 — real staging reauthentication evidence gate

**Date:** 29 October 2026. **Exact input:** `Zakaria-AI-v110-canonical-from-v109.zip`, containing Claude's v107 disclosure triage, v108 step-up deletion, and ChatGPT v109-v110 retention and database-backed attempt-limit changes. **Single canonical line; no new fork.**

## Implementation

This release adds a dependency-free, opt-in **read-only staging Auth verification** for the assumption behind `hasRecentInteractiveLogin`: a recent interactive sign-in must count as recent, while a freshly refreshed token from an old sign-in must **not** count.

- `scripts/check-staging-account-reauth.mjs`: only two `GET /auth/v1/user` calls to a strict Supabase-host-allowlisted **disposable staging** project, with an authenticated JWT from a fresh interactive login and a distinct older-refreshed JWT for the same user. The script first rejects invalid JWT shape, role, issuer, subject, or AMR timestamp; then compares both subjects with the identity verified by Supabase Auth.
- It uses **only** the staging public/anon API key, never a service-role key, password, user-deletion endpoint, prompt or model request. Redirects and caches are disabled; results are bounded; on errors, diagnostics are generic and must not include JWTs or identities.
- `scripts/smoke-v111-staging-reauth.mjs`: **57/57 mocked checks** including valid proof, different users, wrong issuer, wrong role, stale refresh, future time, malformed JWT, invalid host, remote 401/500, unexpected remote identity and sanitized exception. This does **not** prove real Supabase JWT/AMR behaviour.
- Added npm scripts `smoke:v111-staging-reauth` (dependency-free mocked) and `verify:staging:reauth` (manual live check), CI mocked suite, `scripts/verify-offline.mjs` tracking, and `docs/READ-ONLY-STAGING-REAUTH-v111.md` for staging operators.
- Preserved **exact seven named top-level pages**, the forest-green/cream/gold logo and typography, v107 safeguarding fixes, the v108 login and confirmation guard, v109 retention wording, and v110 shared database limiter. No auth-server deletion logic or database migration was modified in this release.

## Results obtained in this sandbox

- **270/270** dependency-free suites; **105,005,431/105,005,431** assertions, 130 runner processes. Repeated randomized/synthetic numeric and privacy cases dominate the count, and are not independent security or religious-fact reviews.
- New v111 test suite **57/57 passed** with the actual staging-checker function executed against a mocked read-only Supabase Auth endpoint.
- `npm run verify:release-config`: **18/18 passed** (source assertions only).
- `npm run scan:secrets`: passed (heuristic pattern scan, not a guarantee against every secret).
- `npm run syntax:scan`: **153 TypeScript/TSX files**, zero syntax diagnostics; this is not a full TypeScript project typecheck.
- `npm ci --offline`: **FAILED** (`ENOTCACHED` yallist@3.1.1); no successful build, Vitest suite, real compiled-browser test, or site deployment in this sandbox.
- `npm run verify:staging:reauth` without configured test tokens: **FAILED CLOSED with exit 2**, no network/deletion. **No live Supabase AMR probe was run.**
- No PostgreSQL binary or real Supabase project, production Groq key, approved mosque knowledge sync, or end-to-end account deletion was available for verification.

## Deployment order / use in review

1. The full application stays **PRIVATE**. Restore locked dependencies on a secure connected runner, run real `npm ci`, typecheck, Vitest, build, compiled browser, and artifact inspection. Validate staged PostgreSQL RLS, v110 shared rate-limit migration, deletion cascade and operating schedule.
2. Deploy to an approved **disposable private staging** Supabase project and apply v110 migration before the account-deletion Edge Function; restrict browser origins and require JWT verification.
3. An operator with a disposable user supplies a fresh-interactive test access JWT and a different valid *older refreshed* JWT from the same account, via an approved transient secret-injection method. Run `npm run verify:staging:reauth` **manually**, not with public CI inputs or stored tokens. See detailed guide.
4. Fail closed and block release if Supabase JWTs lack usable method timestamps, refresh updates the interactive timestamp, the /user endpoint rejects either token, or a token identity mismatches. Do **not** weaken `hasRecentInteractiveLogin` just to satisfy mocks; determine the actual Auth semantics and design a supported alternative if needed.
5. Separately perform the destructive delete-flow checks **only on an approved disposable user**, with operator consent, including recent password proof, stale reauth refusal, 5/6 throttling, DB cascades, failures, and retention cleanup. This new read-only probe cannot demonstrate any of those writes.
6. Qualified safeguarding, Islamic source correctness, Urdu, accessibility, user data retention and current mosque source approval remain mandatory for a real launch.

## Planning progression (not certified)

Implementation **97.5%** (+0.1 percentage point from v110 97.4%), reflecting a new executable release safety check. Production launch readiness **55.5%** (**unchanged**, since neither live staging nor a real React build ran). It would be inaccurate to claim 60% or live readiness based on mocked tests alone.

## Single-source handoff

**Canonical next input:** `Zakaria-AI-v111-canonical-from-v110.zip`. When sending work to Claude or another reviewer, provide this ZIP; do not rebase on v105, v106, v107, v108, v109 or v110. Include `Zakaria-AI-v110-to-v111.patch` for review of exact differences. Do not treat v111 as a live website or official mosque service.
