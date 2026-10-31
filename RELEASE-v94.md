# Zakaria AI v94 — Source maintainer handoff (29 October 2026)

**Status: editable source only; not publicly deployable / not ready for religious-community use.** This source ZIP includes no Supabase credentials, Groq API key, database state, node_modules or production build.

## Changes implemented since v93

- Expanded the shared browser/server chat privacy recogniser for synthetically demonstrated Groq `gsk_`, Supabase `sb_secret_`, AWS access key IDs, Bearer tokens, PEM private-key headings and additional `+44` / `0044` UK mobile number formats. This remains a narrow heuristic, not exhaustive personal-data detection.
- Added `scripts/smoke-v94-privacy-60.mjs`: 60 independently asserted synthetic privacy examples including mocked outgoing wire-body tests.
- Added 141 named source-safety suites: 114 per-surah ayah boundary suites (each with four tested limits), plus 27 distinctly named malicious source-metadata cases (each with three checks). These run in ONE Node process, but each independently fails on an assertion error.
- Added 90,000,000 deterministic property/repeated numeric Qur'an boundary assertions. These are **not 90 million unique test cases**, do not check Qur'an verses or scholarship, and cannot replace any live checks.
- Changed offline runner to report named suite counts transparently (250 independent named suites across 110 runner processes) with strict expected assertion counts.
- Added `npm run verify:release-config`: 18 static source and CI configuration security contracts, now REQUIRED in GitHub Actions before install/build.

## Verified locally in this session

- `npm run verify:offline`: **100,003,902 / 100,003,902 assertions; 250 / 250 suites PASSED**.
- `node scripts/smoke-v94-privacy-60.mjs`: **60 / 60 PASSED** (included above; v91's 60 existing checks continue to pass).
- `npm run verify:release-config`: **18 / 18 PASSED** (separate static source/config gate).
- `npm run scan:secrets`: PASSED heuristic check (not a formal security audit).
- `npm run syntax:scan`: 125 TypeScript/TSX files transpiled (not a full typecheck).
- Chromium standalone HTML preview: 11 / 11 checks PASSED (NOT compiled React UI).

## Important failures / not run

- **Production build did not pass**: registry DNS access failed and dependencies are missing. Running `npm run build` reports missing React/Vitest/Vite type modules. This is a blocked build, not a successful compilation.
- Full npm-dependent Vitest and TypeScript typecheck blocked by missing dependencies.
- No `dist/` bundle exists, so compiled distribution auditing and real React Chromium smoke are BLOCKED.
- No staging hostname configured, so no deployed HTTPS test was run.
- No live Groq, Qur'an source, official mosque source, auth session, Supabase Edge deployment, PostgreSQL migrations/RLS, abuse protection or high-concurrency staging evidence was collected here.
- No qualified scholarly review, independent safeguarding/privacy review or mosque endorsement/branding permission verified.

## Subjective planning estimates (not measured quality or test coverage)

- Implementation: **92.8%** (v93 91.9%)
- Production launch readiness: **53.0%** (v93 52.0%) — modest readiness increase is for tested privacy handling and fail-closed config regression gates. Not operational signoff; large launch gates remain blocked.

## Next action

See `docs/V94-PRODUCTION-RELEASE-RUNBOOK.md`. Use a network-enabled, isolated development environment to install lockfile-pinned dependencies and run CI. Keep production locked until an actual deployed staging site, Postgres RLS checks, live source integrity and independent Islamic review all pass.
