# Zakaria AI v112 — deployment-revision and chained technical staging gates

**Date:** 29 October 2026. **Sole input:** `Zakaria-AI-v111-canonical-from-v110.zip`. This is the v112 canonical continuation, not another fork. All previous Claude safeguarding, step-up reauthentication, account-deletion limit, retention, and seven main pages were preserved.

## Real code changes

- **Chained CI staging:** `.github/workflows/zakaria-ai-ci.yml` now makes its opt-in live staging job depend on BOTH the `app` and `migrations` jobs. A failed or skipped React/Vitest/browser build or disposable PostgreSQL migration test prevents the staging job from claiming success.
- **Deployed revision check:** before browser, CORS or live Groq canary requests, the staging job fetches an HTTPS `/build-info.json` (no credentials, no redirects) and requires its build revision to exactly match that workflow's `GITHUB_SHA`. Missing, stale, malformed, HTML-rewritten, local-only, or incorrectly cached markers fail closed. Manual `npm run verify:staging` now also includes this check.
- **Public source-revision marker:** `npm run build` emits `public/build-info.json` via `prebuild`, recording a 40-character SHA and a supported build host label. Local builds without a SHA get `local-unverified`, which cannot pass staging revision verification. No tokens, secrets or personal data are included. `verify:release` emits the marker before invoking Vite directly.
- **Dist integrity:** the compiled artifact audit requires a small, correctly structured revision marker. Existing simulated compiled-artifact fixtures were updated accordingly without reducing their security assertions.
- **Technical staging evidence:** a final GitHub Actions job runs on manual staging dispatch only and requires **all three** app/migration/staging jobs to succeed. GitHub Step Summary explicitly states this is NOT public launch approval. Review and sign-off are separate.
- **Evidence and docs:** `docs/TECHNICAL-STAGING-EVIDENCE-v112.md`, `scripts/smoke-v112-technical-release.mjs` (68 new focused checks), and new npm scripts.

## Actual verification in this environment

- **271/271** dependency-free suites, **105,005,499/105,005,499** assertions; 131 child runner processes. Millions of assertions are synthetic repeated numeric/privacy permutations, not independent Islamic content/safety reviews.
- **68/68** new v112 checks passed, including source review of the GitHub workflow, version marker construction, mock HTTPS response validation, fail-closed URL and SHA handling, job success/skipped/failure matrix and manual staging contract.
- **21/21** prior production-dist fixture checks, **7/7** prior release-gate tests, **18/18** release-config checks passed.
- `npm run syntax:scan`: 153 TypeScript/TSX files transpiled without syntax diagnostics, **not semantic typechecking**.
- `npm run scan:secrets`: passed heuristic secret scan.
- `npm run prebuild` created `public/build-info.json` with `local-unverified` (correct for this non-CI session).
- `npm run verify:staging:revision` without a staging site/GitHub SHA: **blocked, exit 2**, no external request.
- `npm ci --offline --ignore-scripts`: **blocked**, npm cache missing `yallist@3.1.1` (`ENOTCACHED`).
- `npm run build`: **FAILED** due to unavailable React/Vitest/Vite dependencies and type declarations. It **has not** generated a successful, reviewed production bundle. Large TypeScript diagnostics reflect missing dependency types; not enough evidence to rule out actual code errors after installation.
- NO actual GitHub CI run, Supabase PostgreSQL execution, staging HTTPS site, Groq provider call, real JWT AMR, real account deletion or scholarly approval was available.

## Security and accuracy limitations

- A public SHA marker is a **version consistency signal**, not a signed software provenance attestation or protection against a malicious web host.
- CI result aggregation is a technical preflight. It does not replace database RLS isolation, deletion-cascade tests, safeguarding reviews, legal privacy/retention review, mosque source verification, Urdu quality or Islamic scholar review.
- The exact site must be rebuilt/deployed from the same commit being checked. A hosting service that does not pass supported commit variables creates a local-unverified marker and fails staging by design.
- Keep all seven primary navigation pages and existing logo/forest-green/cream/gold design; no UX changes were needed for this release.

## Deployment checklist

1. Install exact locked dependencies on a network-connected secure runner; run `npm ci`, full `typecheck`, Vitest, `npm run build`, `npm run verify:dist` and real compiled browser smoke tests.
2. Apply and run migrations/RLS against disposable PostgreSQL/Supabase; verify v110 shared account-deletion limit and the actual deletion cascade.
3. Build a **private HTTPS staging site from the same Git commit SHA** (with supported host commit environment variable), verify `/build-info.json`, and run manually dispatched CI staging gate. Keep all credentials out of the browser and GitHub dispatch inputs.
4. Read GitHub's technical-staging Step Summary. Even all green CI jobs are **not** approval for public launch. Obtain independent qualified religious, safeguarding, accessibility, retention, mosque provenance and privacy/security sign-offs.

## Planning progression (NOT certification)

IP **97.6%** (+0.1 percentage point from 97.5% v111), reflecting release-engineering safeguards. PLR **55.5%** (unchanged: no actual build, DB or staging deployment success). Do not represent this as ready for public users.

## Single-source handoff

**Continue only from `Zakaria-AI-v112-canonical-from-v111.zip`.** Provide `Zakaria-AI-v111-to-v112.patch` as the exact change review for Claude or any other editor. Avoid rebasing on v105-v111 or separately reapplying older fixes.
