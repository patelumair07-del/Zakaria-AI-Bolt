# Zakaria AI v79 — eligibility enforcement and compiled release evidence

**Release date:** 28 October 2026. **Base:** independently recovered, complete v78 source archive. **Status:** incremental implementation update, NOT deployed or ready for public use.

## Two distinct completion estimates

| Criterion | v78 | v79 | Basis |
|---|---:|---:|---|
| Implementation roadmap completeness | 80.8% | **81.7%** | Added a mandatory PostgreSQL Auth metadata gate and `user_profiles` age-category constraint, a compiled-artifact security/integrity gate integrated into CI and release scripts, and CI artifact retention after tests succeed |
| Production launch readiness | 50.0% | **50.0%** | Actual npm dependency installation, Vite build, Vitest, compiled Chromium smoke, database migrations, remote staging, live AI and independent mosque approval remain unverified |
| Offline assertions | 10,001,755 | **10,001,804** | 28 server age-gate source tests + 21 compiled-dist audit tests; not 49 independently verified deployed behaviours |
| Offline suites | 88 | **90** | Existing suite plus two new suites |

**Important:** Percentages are illustrative project-planning estimates, not certifiable coverage. Around 9 million assertions are generated numeric Qur'an boundary cases and 900,000 are generated URL citation cases; this is NOT ten million independent Islamic fact checks.

## New: database-side restriction on under-13 account categories

- Migration `supabase/migrations/20261028170000_require_eligible_age_on_signup.sql` creates a `BEFORE INSERT OR UPDATE OF raw_user_meta_data` trigger on `auth.users`.
- Requires a real JSON metadata object containing a string `age_category` in `teens | youth | adults | middle-aged | elderly` and a 1–80-character trimmed display name.
- **Rejects absent and JSON-null fields explicitly** with `IS DISTINCT FROM` to avoid the three-valued SQL `NULL` bypass.
- Direct writes to `public.user_profiles` can no longer persist `age_category='kids'`. Existing under-13 category labels in that table are reset to `NULL` (unknown), not assumed to be adults.
- Test-runner auth schema and concurrent quota fixtures have been updated to supply eligible metadata.
- PostgreSQL smoke tests now include missing/JSON-null/unrecognised category, children, blank/missing display names, metadata-change-to-kids and direct-profile-update-to-kids cases.

**Not verified:** The migration hasn't been executed on an actual PostgreSQL or Supabase database in this environment. Self-attestation can still be false, so this is not reliable age assurance. The trigger will also reject service-created accounts lacking eligible metadata; an authorised rollout should review the effect on invitations and admin provisioning. **Keep public signups disabled until a verified, lawful age-safeguarding process and human review are complete.**

## New: compiled Vite dist/ audit

`scripts/audit-production-dist.mjs` is wired to `npm run verify:dist`, `scripts/verify-release.mjs` and GitHub Actions after the build. It rejects missing compiled index/assets, source `.map` or `.env` leaks, unexpected file types, symlinks, oversized bundles, non-hashed entrypoints/assets, missing JS/CSS targets, unexpected scripts/stylesheets and high-confidence secret patterns. External Google Fonts CSS remains allowlisted. The CI workflow saves a **reviewable build artifact only if all preceding app/build/browser checks succeed**. This does not publish or deploy the app.

**Not verified:** `dist/` was not produced because React/Vite/Vitest dependencies cannot be installed in the current runtime. The audit passed generated adversarial fixture tests, not a real compiled bundle.

## Verification evidence

- Offline verification: **10,001,804 / 10,001,804, 90/90 suites**, see accompanying log.
- Focused: 28/28 age-gate source-contract checks, 21/21 built-artifact audit fixture checks.
- PostgreSQL test harness source checks: 15/15, Bash syntax clean.
- Global TypeScript syntax parser: 109 TS/TSX modules, 0 parse errors. This is **not** semantic TypeScript checking.
- Heuristic secret scan: passed; not exhaustive.
- Full clean React production build: **BLOCKED** due to incomplete locked npm dependency graph, not passed.
- PostgreSQL migration/RLS and concurrent quota integration: **NOT RUN**; no local disposable server installed.
- Real live staging, current mosque feed, data/privacy, reviewer RLS, AI provider and scholarly validation: **NOT RUN**.

## Launch gate

1. Have an authorised maintainer run the CI app job with network access. It must pass locked `npm ci`, `npm test`, strict TypeScript, `npm run build`, `npm run verify:dist` and `npm run smoke:browser`.
2. Run the migration and age bypass tests on a disposable PostgreSQL 16 instance; manually inspect Supabase Auth behaviour and approval/invitation flows in a staging Supabase project.
3. Deploy to private HTTPS staging only, run `npm run verify:staging`, and exercise real authenticated actions and live data.
4. Obtain human safeguarding, privacy, mosque-information and qualified scholarly review; disable public registration until the age assurance policy is approved. No official endorsement without permission.

**Public release decision: HOLD.**
