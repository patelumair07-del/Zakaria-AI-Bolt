# Zakaria AI v97 — production fail-closed provider boundary
29 October 2026

**SOURCE CODE FOR PRIVATE REVIEW ONLY. Not a hosted site, live deployment, religious endorsement, or public-release approval.**

## Functional change from v96

- The chat hook now uses `generateWithSafeDemoFallback` for its real provider decision.
- In **production** (`import.meta.env.DEV !== true`), missing/unconfigured Supabase or Groq provider produces a visible, retriable error with "No AI answer was generated". It **never** substitutes a scripted prototype explanation of religious topics.
- In the **local Vite development server** (`import.meta.env.DEV === true`), the existing explicitly labelled scripted demonstration fallback is still permitted for review and development.
- Existing fixed out-of-scope, privacy and safeguarding responses are not classified as model-generated content and are preserved. Provider/network errors do not trigger the demo fallback, and cancellation is respected.
- The fallback decision is extracted to `src/features/chat/provider-mode-policy.ts` for independent testing and is used directly by `use-zakaria-chat.ts`.
- Added an executable mocked HTTP provider integration suite (`scripts/smoke-v97-production-provider-policy.mjs`) with 31 checks and wired it into dependency-free verification and GitHub Actions.

## Verification completed this turn

- `npm run smoke:v97-production-fail-closed`: **31/31** checks passed; real live-provider request path was exercised via mocked `fetch`, not Groq.
- `npm run verify:offline`: **253/253** offline suites / **105,004,433/105,004,433** executed assertions passed (113 runner processes). Most assertions are repeated numerical/property permutations, *not* independent release audits.
- `npm run syntax:scan`: **126** TS/TSX files syntax-transpiled; no syntax errors (not the production build).
- Global TypeScript strict semantic typecheck for `provider-mode-policy.ts` and its imported provider dependencies: passed. Not a full application typecheck.
- `npm run scan:secrets`: passed a limited heuristic scan, not a professional audit.
- `npm run verify:release-config`: **18/18** source/CI checks passed.
- `npm ci --offline --ignore-scripts`: **blocked** with `ENOTCACHED` missing package tarball. Registry DNS `EAI_AGAIN` also observed in this environment; npm dependencies cannot be restored here.

## Hard blockers before production launch

1. Resolve dependency registry access on a machine with working npm internet access. Run `npm ci` followed by `npm test`, `npm run typecheck`, `npm run build`, `npm run verify:dist`, `npm run smoke:browser`. Save clean logs from a **real compiled app**.
2. Apply database migrations against **disposable** Supabase/PostgreSQL staging; actually verify RLS, account isolation, age handling, deletion, quotas and concurrent requests.
3. Configure private staging with real **public** Supabase credentials in the browser and private Groq credentials **only** in the Edge Function. Run the HTTPS staging checks, real Chromium DOM smoke and live provider canary from the workflow. No staging credentials have been supplied or changed in this session.
4. Secure independent mosque/content owner approval, qualified Islamic source/citation and safeguarding review, GDPR/privacy/data-retention review, and branding approval before public access or community endorsement.

## Progress (subjective planning estimates, not operational green release gates)

- Implementation: **93.8%** (v96: 93.5%).
- Production launch readiness: **54.5%** (v96: 54.0%). This small increase reflects the verified *fail-closed source behaviour* and automated regression check; not an installed build, green external CI, live database, private staging or religious review.

The next meaningful jump to 60%+ must come from obtaining the real npm build/compiled browser and database/staging test evidence, **not** adding millions of repeated assertions.
