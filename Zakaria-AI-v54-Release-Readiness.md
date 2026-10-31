# Zakaria AI v54 — release readiness

**Status: NOT READY for final external review, real personal data, pilot, or public deployment.**

## New changes

- Submitters can view their own submitted feedback history and latest decision.
- Account-switch render gate prevents prior reviewer state from being rendered until membership is rechecked for the current user.
- Database rate-limit guard limits authenticated users to eight proposals per rolling hour with per-account advisory locking.
- Reviewers cannot record a decision against their own proposals.
- Reviewer decisions remain in the audit history when a reviewer account is deleted; the reviewer ID is anonymised to `NULL`.
- Review smoke coverage increased to 52 focused checks.

## Local evidence

- Dependency-free verification: **5,904/5,904 checks across 46 suites passed**.
- Review workflow smoke: **52/52 passed**.
- Provider response smoke: **20/20 passed**.
- Syntax scan: **91 TypeScript/TSX files transpiled with zero syntax diagnostics**. It is not a semantic type-check.
- Heuristic credential scan: passed, but it cannot prove that every secret or personal datum is absent.
- ZIP archive integrity: passed after packaging (`unzip -t`).

## Blocked / not verified

- `npm ci` cannot complete because the registry returns `EAI_AGAIN`; npm also emitted `Exit handler never called!`. Full Vitest, semantic type-check and production build are consequently blocked.
- PostgreSQL/Docker are not installed, so no actual migration or RLS database test was run. The SQL integration test script is source-only until run in a disposable test database.
- Live provider/Supabase integration, account lifecycle/deletion, reviewer provision/revocation, real rate-limit concurrency, browser/mobile rendering, keyboard/screen-reader/accessibility testing, privacy/security review and deployment are unverified.
- Qualified religious review, authorised mosque source validation, permission for community materials/recordings and written mosque approval remain external gates.

## Required gates for 100%

1. Install from the lockfile in a network-enabled environment; pass full typecheck, Vitest and production build.
2. Apply migrations and run the disposable PostgreSQL/Supabase tests, including separate-account row-level-security checks, reviewer grant/revocation, own-proposal decision denial, rate-limit concurrency, submitter deletion cascades, and reviewer deletion with audit retention.
3. Run real browser tests on desktop and mobile; verify session switching, proposal submissions/history, request timeout/error states, keyboard, screen-reader and privacy behaviours.
4. Validate live provider responses and official Zakaria source refresh behaviour without invented prayer times, announcements, services or contact details.
5. Complete independent security, privacy and safeguarding review. Do not use real children accounts; the guardian checkbox is self-attestation rather than verified consent.
6. Obtain qualified religious review and permission for any mosque/community material; secure written approval before presenting this as an official mosque service.
7. Confirm deployment, monitoring, incident handling, backup/recovery and rollback procedures; conduct actual external reviewer sign-off.

Offline checks show selected local safeguards; they do not validate Islamic interpretations, authenticate hadith, certify mosque facts, or establish release readiness.
