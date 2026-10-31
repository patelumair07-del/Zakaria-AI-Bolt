# Zakaria AI v19 — reliable development workflow

Date: 25 October 2026

## Goal

Reduce repeated, confusing failures without hiding failed checks or weakening release criteria. This update adds local diagnostics and an explicit staged verification path. It does not claim to fix unavailable registry access, live mosque website access, Docker/PostgreSQL availability, or the need for independent safeguarding approval.

## Changes

- `npm run doctor`: read-only, network-free diagnosis of Node.js version, manifest, lockfile, and installed build/test dependencies. Missing prerequisites are labelled `BLOCKED`; optional tools are informational. It does not install packages or change files.
- `npm run setup:deps`: runs `npm ci --prefer-offline --no-audit --no-fund` using the existing lockfile, with at most three attempts for known transient network errors and a bounded 180-second attempt timeout. It stops on non-transient failures and does not fall back to `npm install` or update dependency versions.
- `npm run verify:local`: runs dependency-free tests, syntax scan, and heuristic secret scan; useful even without network access or `node_modules`.
- `npm run verify:release`: runs offline gates first, then attempts semantic typecheck, Vitest, and production build only when the required dependencies are present. It returns exit code 2 if those full gates are blocked, rather than calling the release verified.
- Declares Node.js `^22.12.0 || ^24.0.0 || >=26.0.0`, matching the locked Vitest 5 engine range and the project's use of Node type stripping.
- Adds `scripts/smoke-dev-workflow.mjs` with eleven assertions and includes it in the offline verification suite.

## Verification performed in this environment

- Dependency-free suite: **829/829 assertions across 33 suites passed**.
- TypeScript/TSX syntax scan: **87 files, zero syntax diagnostics**.
- Heuristic secret scan: passed; not a guarantee that every secret or personal datum is absent.
- Environment doctor: Node.js 22.16.0 and lockfile present; Vite, TypeScript and Vitest dependencies are not installed. Docker and PostgreSQL client are unavailable (optional to offline checks, required for the relevant isolated migration workflow).
- Full semantic typecheck, Vitest run, and production bundle: **BLOCKED / NOT RUN** because dependencies are missing. This is not recorded as a pass.
- Live official prayer timetable/events, browser end-to-end flows, real migration execution, and independent safeguarding review remain separate release gates.

## Recommended developer routine

1. Run `npm run doctor` first.
2. Run `npm run verify:local` while offline.
3. When registry access is available, run `npm run setup:deps`.
4. Run `npm run verify:release` and save the full logs and exit code.
5. Test migrations only against a disposable local database or isolated staging project, never production.
6. Keep live-source UI in an unavailable state when verification fails; never fill in guessed prayer times or events.

## Safety principles retained

- Missing or stale timetable/event data fails closed.
- Do not weaken tests just to achieve green output.
- No secrets are added to the client bundle or source tree.
- The safeguarding secondary classifier remains disabled until the authorised independent review is complete.
- This update is a development reliability improvement, not a production release or official Zakaria Masjid endorsement.
