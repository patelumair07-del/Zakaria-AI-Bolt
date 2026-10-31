# Zakaria AI v71 — Staging handoff (27 October 2026)

**Current progress:** 75.4% implementation estimate; 49.0% evidence-backed production-readiness estimate. Both real targets are **100%**. The 10,001,478/10,001,478 passing assertions across 75 dependency-free suites are valid offline checks but are **not** evidence of independently validated Islamic content or live app deployment.

## Start here

Unzip the archive, inspect `README.md`, `REVIEW-READINESS.md`, `docs/PROJECT-PROGRESS-v71.md` and `docs/RELEASE-EVIDENCE-v71.json`. The full source can be edited by a developer/reviewer. Reviewers must not assume their editorial corrections automatically publish.

## Tests to run before any public pilot

1. On a trusted machine with npm registry access, run `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, `npm run smoke:browser`. Keep the complete logs, fix failures, rerun.
2. On a **fresh disposable PostgreSQL 16** test database, apply migrations with the provided guarded harness. Test reviewer permissions, row-level security, count limits, concurrency, deletion and time-based abuse.
3. Connect a staging Supabase project with dummy accounts only, and test refresh/sign-out, cross-tab account changes, private notebook separation, saved conversation export, and submission of review corrections.
4. Confirm today's Zakaria Salah/Jumu'ah timetable and events directly against approved official sources. Do not show expired prayer times or invent events.
5. Have a qualified scholar review the religious-answer and citation behaviour; arrange mosque-operator permission, age assurance, UK privacy/safeguarding review, incident response, monitoring and rollback before enabling public accounts.

## Limitations

- Browser note and auth storage is not end-to-end encrypted; do not enter real sensitive data in an unapproved prototype.
- The 20-chat server-side quota trigger and reviewer database controls were **not tested on PostgreSQL** here.
- `npm run verify:release` intentionally exits **2 (blocked)** until the missing dependencies are restored. Treat this as a release blocker, not as a successful production gate.
- The HTML website preview is separate from the React/Vite application and does not prove that the live chatbot works.

