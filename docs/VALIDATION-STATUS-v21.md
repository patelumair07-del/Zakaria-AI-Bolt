# Zakaria AI v21 — Validation status

Date: 2026-10-25

## Checks actually run in the current environment

- Dependency-free verification: **854/854 assertions passed across 35 suites**.
- TypeScript/TSX syntax scan: **87 files, zero syntax diagnostics**. This is a syntax check only; it does not establish semantic types or a successful app build.
- Heuristic secret-hygiene scan: passed. This cannot guarantee that every credential or personal datum is absent.
- Environment doctor: Node.js 22.16.0 and project/lockfile present; required app dependencies are absent.
- Dependency installer: preflight correctly stops before a long install when the npm cache is empty and registry DNS fails.

## Blockers that remain real

The current execution environment cannot resolve `registry.npmjs.org` (`EAI_AGAIN`) or `registry.npmmirror.com`, and the npm cache contains no entries. There is no configured HTTP(S) proxy. Therefore the locked packages cannot be fetched here. I did not replace package versions, fabricate `node_modules`, or claim that the full test suite passed.

The following remain **not verified** in this environment:

- Full TypeScript semantic typecheck and module resolution.
- Vitest application test suite.
- Vite production build.
- PostgreSQL migration/RLS integration run (Docker and PostgreSQL client are absent locally).
- Real browser end-to-end testing.
- Live Zakaria Masjid timetable/events verification and deployed-service behaviour.
- Independent religious, privacy and safeguarding review.

## Practical route to unblock full validation

The repository CI workflow is configured for pushes to `main`/`master`, pull requests, and manual `workflow_dispatch` runs on a GitHub-hosted Ubuntu runner. It uses `npm run setup:deps`, then runs Vitest, typecheck, production build, offline checks, syntax/secret scans, and a separate PostgreSQL 16 migration/RLS job.

After transferring this project to the intended Git repository and pushing the branch, run **Actions → Zakaria AI CI → Run workflow** (or open a pull request). Treat the full release gate as unblocked only after both CI jobs finish successfully. A workflow definition is not proof of a successful run.

Local commands:

```bash
npm run doctor
npm run setup:deps
npm run verify:release
```

If the registry preflight reports DNS or route failure, fix the machine/network's registry access or run the commands on a network-enabled machine. Do not bypass the lockfile or mark blocked gates as passed.
