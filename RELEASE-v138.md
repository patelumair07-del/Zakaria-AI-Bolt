# Zakaria AI v138 — Two-phase live staging scope and Groq canary

**Date:** 31 October 2026. **Canonical parent:** `Zakaria-AI-v137-COMPLETE-SOURCE.zip`. This is a direct continuation of v137, not a rewrite of older branches.

## What changed in code

- Replaced the weak single-question Groq staging canary with an ordered two-phase probe in `scripts/check-live-staging-provider.mjs`. First it requires the deployed Supabase Edge Function to refuse the ordinary worldly question **“What is the best graphics card for gaming?”** with the expected Islamic-only `scope-blocked` reply. **Only if that passes**, it requests **“What is wudu?”** and requires a sensible `live` response rather than a demo/unconfigured reply or an unrelated answer. These are intentionally synthetic prompts with no personal data.
- Both responses must be HTTPS Supabase project responses, HTTP 200 JSON, no-store and nosniff, read under a strict 64 KiB limit with fatal UTF-8 decoding. No redirects, bearer-token misuse or arbitrary domains are accepted. Errors are generic to avoid echoing secrets or sensitive URLs. This is a *canary*, not a theological grading system.
- The live answer cannot pass when `citationSafetyFallback` is set, its text is too short/long or it lacks any mention of wudu/ablution/ritual purification. This does not establish doctrinal correctness or citations; it catches only obvious transport/content failures.
- Expanded `scripts/smoke-v133-stack-runtime.mjs` from 15 to **16** checks. Its new case calls the **actual Edge handler**, with mocked Supabase RPCs and no live Groq, and verifies the worldly question returns a fixed refusal before the provider-budget RPC or Groq HTTP call.
- Updated the older staging-canary suite (`scripts/smoke-v95-provider-canary.mjs`) to test the actual two-call contract (**18/18**). Added `scripts/smoke-v138-staging-scope-and-provider.mjs` with **32/32** focused mocked HTTP checks for ordering, fail-closed refusal, invalid headers, network errors, size, JSON and irrelevant model answers. Registered the new suite in `verify:offline`, npm and both GitHub CI workflows.

## Evidence gathered in this workspace

- Full dependency-free regression: **303/303 suites, 105,006,743/105,006,743 reported assertions** (most are repeated and synthetic tests, not independent user conversations or Islamic scholarly reviews).
- New focused scope-and-provider suite: **32/32** passed. Updated v95 suite: **18/18** passed. Actual original Edge handler with simulated RPC/model HTTP: **16/16** passed.
- Source-only TS transpile scan: **158/158** files; heuristic secret scan passed; release configuration **18/18**; both CI YAML documents parsed; package-lock metadata readable with `npm ls --package-lock-only --depth=0`.
- `npm run setup:deps` **BLOCKED (exit 2):** local DNS cannot resolve registry.npmjs.org and no proxy is configured; npm cache is empty. This round did **not** produce or claim a real full semantic typecheck, Vitest run, React/Vite build, compiled browser run, deployed Supabase Auth/Postgres validation or live Groq request.
- No production secrets, Supabase database records, live model credits, hosting deployments or remote accounts were modified.

## Important nuance

The ordinary worldly question should be answered by a **fixed server-side refusal**; it is designed not to reach the paid Groq path. The local Edge-handler mock verifies that ordering. The real staging canary only observes HTTP response behaviour and cannot independently prove zero billable provider requests without inspecting trusted live telemetry and the database quota records. A real test may still fail with 503 until the deployed Supabase proxy is verified to provide an unspoofable, single-address client IP. Never bypass that protection to get a green result.

## Remaining launch gates

1. Connect/copy the canonical source to an approved **private** GitHub repository and run the included Node 22/24 `zakaria-real-react-build.yml` workflow. This is necessary to resolve npm, prove actual Vitest/typecheck/build/browser results, and obtain the build artifact.
2. Apply migrations to a **disposable isolated** Supabase project. Verify live Auth, recent-sign-in deletion, RLS, concurrency, rate limits, and gateway-overwritten IP identity.
3. Deploy the identical tested Git revision to private HTTPS staging, configure the approved origin and server-side Groq secret through managed secret storage, and explicitly opt in to the two-phase live canary. Inspect provider-budget telemetry rather than assuming zero cost.
4. Complete independent Islamic-content/safeguarding, accessibility, privacy and official mosque-provenance review before public launch.

**Planning indicators, not certifications:** IP **99.2%** (unchanged historical baseline), PLR **55.5%** (unchanged). The real build and live provider remain unverified. **Next canonical archive: `Zakaria-AI-v138-COMPLETE-SOURCE.zip`.**
