# Zakaria AI v21 patch notes

- Tightened the supported Node engine range to match the locked Vitest 5 runtime requirements: Node 22.12+ within 22.x, 24.x, or 26+.
- Synced the package manifest and lockfile root engine metadata.
- Improved the dependency installer so an empty npm cache triggers a bounded registry preflight before `npm ci`; registry DNS/route failures stop quickly with a clear diagnostic rather than wasting time in repeated install attempts.
- Preserved the lockfile and bounded retries for transient errors.
- Updated CI to use the resilient dependency setup command.
- Added environment-constraint smoke tests and updated the CI harness test to recognize the new installer.
- Added an explicit validation status report documenting what passed and what remains blocked.

## Verification performed

- `node scripts/verify-offline.mjs`: 854/854 assertions across 35 suites passed.
- `node scripts/syntax-scan.mjs`: 87 TypeScript/TSX files, zero syntax diagnostics.
- `node scripts/scan-handoff-secrets.mjs`: heuristic scan passed.
- `node scripts/doctor.mjs`: Node version and project metadata passed; dependencies blocked because they are not installed.
- `npm run setup:deps`: correctly stopped at the bounded registry preflight because DNS lookup for the npm registry returned `EAI_AGAIN` and the npm cache was empty.
- `node scripts/verify-release.mjs`: offline gates passed; full typecheck, Vitest and production build explicitly remain blocked until dependencies can be installed.

This is not a release-ready declaration. PostgreSQL integration, browser E2E, live-source verification, full build/test, and independent religious/privacy/safeguarding reviews remain outstanding.
