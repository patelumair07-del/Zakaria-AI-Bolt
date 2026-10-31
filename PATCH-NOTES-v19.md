# Patch notes — Zakaria AI v19

- Added read-only `npm run doctor` for quick local environment diagnosis.
- Added bounded, transient-network-only `npm run setup:deps`; preserves `package-lock.json` and uses `npm ci`.
- Added staged `npm run verify:local` and `npm run verify:release` workflows.
- Declared Node.js >=22.
- Added eleven development-workflow smoke assertions to the offline suite.
- Offline suite: 829/829 assertions across 33 suites passed.
- Syntax scan: 87 TypeScript/TSX files, zero syntax diagnostics.
- Full typecheck/Vitest/build remain blocked until dependencies are installed. Live source, database, browser and independent safeguarding gates remain unverified.
