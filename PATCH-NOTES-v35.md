# Zakaria AI v35 — verification-focused follow-up

This release continues the feature freeze. It addresses two small dashboard transparency/accessibility gaps and strengthens configuration checks. It does not claim a production build or full Vitest run.

## Changes

1. The dashboard's initial timetable status now exposes `aria-busy="true"` while the initial source check is pending, helping assistive technology distinguish loading from settled status.
2. The dashboard no longer shows a bare `—` for "Last checked" before the first source check. It shows `Checking…` during an active initial check or `Not checked yet` when no check is running.
3. Added dependency-free assertions for both dashboard behaviours.
4. Expanded environment constraints checks to assert that `.env.example` documents server-side AI/Hadith settings, documents the proxy/safeguarding release gates, and does not prefix known server secrets with `VITE_`.
5. Updated the offline verifier's expected counts to match the added assertions.

## Verification performed

- `node --experimental-strip-types scripts/smoke-dashboard-engine.mjs`: passed 17/17.
- `node scripts/smoke-env-constraints.mjs`: passed 15/15.
- `node scripts/verify-offline.mjs`: passed 908/908 assertions across 39 dependency-free suites.
- `node scripts/syntax-scan.mjs`: see `zakaria-v35-syntax-scan.log`; this transpile-based scan is not a semantic TypeScript check.
- `node scripts/scan-handoff-secrets.mjs`: see `zakaria-v35-secret-scan.log`; heuristic scans cannot prove the absence of every secret.
- `npm ci` was attempted but timed out in this environment. Dependencies are not installed, so `npm run typecheck`, full `npm test`, and `npm run build` remain unverified.
- No PostgreSQL migration, Supabase staging deployment, real-browser, mobile, or screen-reader checks were run.

## Remaining release blockers

- Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` in a network-enabled environment and preserve exact logs.
- Execute migrations against a disposable PostgreSQL database.
- Verify signup/signin, saved conversations, deletion, rate limiting and proxy trust behaviour in a non-production Supabase project.
- Test browser and screen-reader behaviour, including the dashboard loading state.
- Obtain documented qualified-scholar, safeguarding, privacy/data-protection and authorised mosque review. Do not imply Zakaria Masjid endorsement without explicit written permission.
- Urdu is still not implemented in the React app; the standalone preview states that its Urdu toggle is preview-only.

## Status

Source-reviewed prototype with dependency-free checks passing. Not a verified production build and not approved for a community pilot.
