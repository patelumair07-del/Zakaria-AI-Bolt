# Zakaria AI v22 — Validation status

Date: 2026-10-25

## Checks run in this environment

- Dependency-free verification: 861/861 assertions across 36 suites (including release-gate integrity).
- TypeScript/TSX syntax scan: 87 files; zero syntax diagnostics.
- Heuristic secret-hygiene scan: passed; not a guarantee that all credentials or personal data are absent.
- Release verifier tested against the present incomplete dependency tree; it must report missing entrypoints as blocked.
- `npm run setup:deps` attempted. It stopped at registry preflight with `EAI_AGAIN` for `registry.npmjs.org`; no lockfile/package versions were changed.

## Still not verified

- Semantic TypeScript check and module resolution.
- Vitest application tests and Vite production build.
- PostgreSQL migrations and RLS against a real disposable PostgreSQL service.
- Browser end-to-end behaviour.
- Live official-site timetable/events compatibility and deployed edge-function behaviour.
- Independent religious, privacy, and safeguarding review.

## Next action to unblock full gates

Run on a network-enabled machine or the configured GitHub repository:

```bash
npm run setup:deps
npm run verify:release
npm test
npm run typecheck
npm run build
npm run test:migrations:postgres
```

The PostgreSQL runner requires a local loopback server, a test-named database and explicit `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1`. Do not point it at a real or remote database. The CI workflow creates a disposable PostgreSQL 16 service for this purpose.
