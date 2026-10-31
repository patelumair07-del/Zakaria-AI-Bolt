# Zakaria AI v134 — Trustworthy npm installation and GitHub real-build proof

**Date:** 31 October 2026. **Sole parent:** `Zakaria-AI-v133-COMPLETE-SOURCE.zip`, with prior v128–v133 security, design, seven main pages, Deen-only boundaries and provider validations preserved. This iteration adds build infrastructure and does not replace the offline site or claim a connected deployment.

## New or changed

1. Fixed `scripts/install-dependencies-resilient.mjs` so a blocked npm `/-/ping` endpoint does not automatically suppress actual package installation. Trusts exact lockfile, tries a complete preseeded cache if available, tests registry DNS or configured proxy, and makes bounded real `npm ci` attempts only when a network route exists. Refuses unsupported Node versions and impossible DNS situations.
2. Added `.github/workflows/zakaria-real-react-build.yml`: independent GitHub-hosted Node 22/24 runs; exact official-registry `npm ci`, lockfile mutation check, original-code mocked integration, REAL Vitest + TypeScript + Vite build + compiled distribution audit + headless Chromium. Uploads reviewed dist and evidence only after all pass. No Groq/Supabase credentials are injected.
3. Added `scripts/check-v134-lock-provenance.mjs`: 137 official-registry SHA-512 integrity-pinned tarballs, 138 lockfile entries, unchanged root dependencies. Rejects mismatched or foreign tarballs.
4. Added `scripts/write-v134-build-proof.mjs`: when run in a successful GitHub job, requires compiled output and a deployed-revision-style marker matching `GITHUB_SHA`, then records artifact file hashes. It cannot run successfully on this unbuilt local project.
5. Added 18 focused dependency/workflow policy checks in `scripts/smoke-v134-npm-unblock.mjs`, wired into original offline runner and original CI. Two older source-only contracts were updated to test the new stricter install semantics, rather than assert old variable names or require a ping gate.
6. Added `docs/V134-NPM-REAL-BUILD-RUNBOOK.md`, including GitHub/recovery steps and accurate limitations.

## Evidence collected (not simulated production success)

- npm cache: empty. Official npm registry DNS: unavailable (`EAI_AGAIN`). Proxy: not configured. `npm ci --offline` blocked by uncached `yallist@3.1.1`. yarn registry, jsDelivr, GitHub raw similarly DNS-blocked. No safe workaround can fetch all missing locked packages from this workspace.
- Node v22.16.0: installed. Chromium: installed. Real React/Vitest: not installed; production build not run successfully.
- Trusted npm origin/integrity: 137/137 pinned tarball records validated.
- 18/18 new v134 checks. All **299/299** dependency-free suites and **105,006,644/105,006,644** reported assertions passed (dominantly synthetic repetitions).
- Original-code React-side chat→Supabase Edge handler→mocked RPC/Groq: 11/11 (not live). 158/158 TS/TSX transpilation-only syntax checks; secrets heuristic passed; 18/18 release configuration checks.
- New GitHub workflow YAML parses. **Not executed on GitHub**: no connected repo identified, no remote CI results available. **Real Supabase Auth/Postgres and Groq not tested**, no hosting performed.

## Launch estimates

IP **99.2%**, PLR **55.5%**, both planning estimates unchanged. No defensible PLR increase until real production React build and staging integrations pass. No mosque endorsement claimed.

## Handoff

Only continue from `Zakaria-AI-v134-COMPLETE-SOURCE.zip`. Use GitHub Actions to lift the network blocker. Do not fork from older archives or overwrite v128 account-security protections. See `docs/V134-NPM-REAL-BUILD-RUNBOOK.md`.
