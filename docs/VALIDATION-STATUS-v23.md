# Zakaria AI v23 — Validation status

Date: 2026-10-25

## What changed

- CI runs the dependency-free verification suite, TypeScript/TSX syntax scan, and heuristic secret scan before npm dependency installation. An npm registry outage therefore no longer prevents those independent checks from running first.
- CI collects and uploads a short diagnostic artifact for both application and PostgreSQL jobs, including after failures. Artifacts are retained for 14 days.
- Added `scripts/diagnose-blockers.mjs` and `npm run diagnose:blockers`. The report excludes environment variables and credentials by design. Network probing is opt-in via `node scripts/diagnose-blockers.mjs --network` and has a bounded timeout.
- Added an eight-assertion CI diagnostics smoke test to the offline suite.

## Tests actually run here

- Dependency-free suite: **868/868 assertions across 37 suites**.
- TypeScript/TSX syntax scan: **87 files; zero syntax diagnostics**.
- Secret-hygiene scan: passed its heuristic checks only.
- Diagnostic collector executed successfully and correctly reported missing React/Vite/TypeScript/Vitest package entrypoints, empty npm cache, and available Chromium.
- CI diagnostics smoke test: **8/8 passed**.
- Registry probe: **failed with `EAI_AGAIN` resolving `registry.npmjs.org`**.
- Archive integrity: checked after packaging.

## Still not verified

- Semantic TypeScript check and module resolution with project dependencies installed.
- Actual Vitest suite and Vite production build.
- Real PostgreSQL migrations and RLS integration.
- Actual browser execution of the React app; Chromium is installed but the app's dependencies are not, so no real app bundle can be launched.
- Live official-site compatibility and deployed edge-function behaviour.
- Independent religious, privacy, and safeguarding review.

No deployment was performed. A green offline suite does not imply release readiness.

## Unblocking commands

On a network-enabled machine or in GitHub Actions:

```bash
npm run diagnose:blockers
npm run setup:deps
npm run verify:release
npm test
npm run typecheck
npm run build
```

For a safe environment diagnostic that also tests npm registry reachability:

```bash
node scripts/diagnose-blockers.mjs --network
```

The CI workflow now runs dependency-free checks before `npm run setup:deps` and uploads diagnostics on failures. The remote workflow has not been triggered from this environment.
