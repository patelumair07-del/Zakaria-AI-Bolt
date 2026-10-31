# Zakaria AI v77 — build, deployment, and privacy hardening

**As of:** 28 October 2026. **Base:** verified, complete Zakaria AI v76 ZIP.

## Two separate goal scores

| Measure | v76 | v77 | Target | Basis |
| --- | ---: | ---: | ---: | --- |
| Implementation completeness | 79.0% | **80.2%** | 100% | Roadmap estimate: auth-storage validation, deployment headers, release preflight and CI repair implemented |
| Production launch readiness | 49.0% | **50.0%** | 100% | Modest credit for locally HTTP-verified deployment security contracts and a fail-closed real-host release gate; NOT evidence of an actual live deployment |
| Offline assertions | 10,001,682 / 10,001,682 (83 suites) | **10,001,728 / 10,001,728 (87 suites)** | Correctness | A large fraction are generated or repeated boundary checks, not independent Islamic source verification |

**Scores are indicative estimates, not test coverage or certified readiness.** The production readiness estimate does not imply that a Supabase project, hosting provider, reviewer role, real mosque timetable, Islamic source checks or scholarly approval have passed. They have not.

## Completed and tested in v77

1. **Stored session validation.** Added `src/features/session-storage-validation.ts`. It rejects malformed, unreasonably old/future, oversized and forged-ID localStorage sessions before credentials are reused. Only validated public-facing fields survive parsing; invalid records are cleared. This cannot authenticate users or protect secrets from JavaScript injection. Tests: 13/13.
2. **Static host security headers.** Added `public/_headers` for Netlify / Cloudflare Pages and `vercel.json` for Vercel. Both specify restrictive script CSP, iframe denial, nosniff, no-referrer, restricted browser permissions, HSTS, and no-store HTML. Vite fingerprinted `/assets/*` remain safely cacheable. Unit + actual local HTTP response checks: 16/16.
3. **Fail-closed staged release gate.** Added `scripts/check-staging-release.mjs`. It refuses to run without a canonical public HTTPS URL, checks compiled React HTML rather than the Vite development shell, rejects permissive CSPs and missing security headers, and bounds fetched HTML size and request duration. It never sends tokens or cookies. Mocked validation tests: 12/12; **no deployed staging server was available**.
4. **Safer account deletion responses.** `zakaria-account-delete` replies are now explicit UTF-8 JSON and `no-store`/`nosniff`; bearer identity verification and server-only admin deletion remain in place. Source-contract tests: 5/5.
5. **CI reliability repaired.** Previous workflow ran the TypeScript syntax scanner before installing TypeScript on clean GitHub runners, relying on an optional globally installed compiler. Syntax scan now follows the lockfile installation; the dependency-free safety suite and secret-pattern scan remain before install. Added an opt-in live-staging gate to GitHub Actions workflow dispatch. Legacy smoke tests updated and passing.
6. **Release hygiene.** Removed stale `tsconfig.tsbuildinfo` from the distributable and added `*.tsbuildinfo` to `.gitignore`.

## Verification executed

- `node scripts/verify-offline.mjs` **10,001,728/10,001,728 passing in 87 suites**.
- `node scripts/syntax-scan.mjs` **108 TS/TSX files syntax-transpiled** with zero reported diagnostics.
- `node scripts/scan-handoff-secrets.mjs` **passed heuristic key scan**; not comprehensive.
- Isolated **strict TypeScript** check on modified auth/session modules and their dependencies: **passed**, using a temporary `ImportMeta.env` ambient declaration because package-managed Vite types were unavailable.
- Local actual HTTP transport test for host header values: **passed**; not the deployment provider itself.
- Staging release checker correctly exited **2 (BLOCKED)** because `ZAKARIA_STAGING_URL` is unset.
- Real Chromium header-policy test attempted against localhost and returned **`ERR_BLOCKED_BY_ADMINISTRATOR`**; NOT passed.
- `npm ci --offline`: **ENOTCACHED** (`yallist-3.1.1.tgz`), and npm registry live DNS probe returned `EAI_AGAIN`. Full `npm run build`, Vitest, compiled React browser smoke, PostgreSQL migration checks and real Supabase integration remain **BLOCKED/NOT RUN**.

## No-go requirements before public use

- Restore network access to package registry; locked `npm ci`, full semantic TypeScript, Vitest, real Vite build and compiled React browser smoke all green.
- Verify these exact security headers **at the public staging host**, including `Content-Security-Policy`, privacy no-store and actual frontend connections. Custom Supabase domains require an explicit reviewed CSP update; do not blindly weaken `connect-src`.
- Run migrations, role-based RLS, concurrent saved-chat quota, reviewer draft protection, and account deletion in disposable PostgreSQL/staging Supabase. Verify IP-forwarding headers are gateway-overwritten before enabling the chat provider and abuse controls.
- Verify the **current** London-date official timetable, Jumu'ah schedule separately, source ownership/permission, content accuracy and graceful failure when unavailable.
- Independent Islamic scholarly, mosque-owner/representative, privacy and safeguarding approval. This prototype is not endorsed until permission is actually granted.

**No passwords, live provider keys, public database roles or sensitive user content are included in the distributed release.**
