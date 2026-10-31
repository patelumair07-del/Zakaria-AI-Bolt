# Zakaria AI v22 — Release-gate integrity

Date: 2026-10-25

## Changes

- The release verifier now checks the exact TypeScript, Vitest and Vite entrypoint files it invokes. Empty package directories or partial dependency installations cannot be mistaken for a usable dependency tree.
- Added a dependency-free release-gate integrity suite covering required CI stages and the PostgreSQL test runner's disposable-database and loopback-host safeguards.
- Added `npm run smoke:release-gates` and included the suite in `npm run verify:offline`.
- No application features, account data handling, or database policies were changed in this patch.

## Validation scope

The dependency-free checks and syntax scan can run without npm downloads. The semantic TypeScript check, Vitest suite, production build, real PostgreSQL migration run, browser end-to-end tests, live Zakaria website checks and independent religious/privacy/safeguarding review remain separate gates until actually run successfully.
