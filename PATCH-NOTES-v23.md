# Zakaria AI v23 — CI observability and unblock path

- Reordered CI so dependency-free safety/integration checks, syntax scan, and heuristic secret scan run before npm install.
- Added a safe diagnostic collector (`scripts/diagnose-blockers.mjs`) and `npm run diagnose:blockers`.
- Added optional, bounded npm registry probing (`--network`) without dumping environment variables or credentials.
- Added always-run diagnostic artifact collection and 14-day artifact upload to the app and PostgreSQL CI jobs.
- Added eight assertions for CI order, artifact upload, diagnostic privacy, bounded network checks, dependency detection, and local execution.
- Verification: 868/868 dependency-free assertions across 37 suites; syntax scan 87 files with zero diagnostics; secret scan passed heuristics; npm registry remained blocked by `EAI_AGAIN`.
- Full TypeScript typecheck, Vitest, production build, PostgreSQL, browser, live-source and independent review gates remain unverified.
