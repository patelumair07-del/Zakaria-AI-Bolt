# Zakaria AI v54 — review history and governance safeguards

Date: 26 October 2026

## Changes in this iteration

- Added a submitter-facing **My answer feedback** area showing the account's own submitted answer excerpt, suggested correction and latest editorial decision / reviewer note.
- Kept the full reviewer queue gated by active, out-of-band reviewer membership; ordinary users see only their own submissions.
- Added a render gate tied to the currently authenticated user ID so stale reviewer state/data is not displayed while account membership is being rechecked after an account switch.
- Added a database-enforced maximum of eight proposal submissions per authenticated user per rolling hour, protected by an advisory transaction lock against concurrent races.
- Added a database policy rejecting reviewer decisions on a reviewer's own proposal.
- Extended the review smoke suite to 52 assertions and updated the dependency-free suite manifest.
- Updated end-user docs to explain rate limits, private status history, self-review prevention and the distinction between editorial follow-up and publishing.

## Verification status

- Dependency-free tests: 5,904/5,904 across 46 suites passed.
- Review workflow smoke tests: 52/52 passed.
- Provider response smoke tests: 20/20 passed.
- Syntax scan: 91 TypeScript/TSX files, zero syntax diagnostics (not a semantic type-check).
- Heuristic credential scan: passed.
- Full `npm ci` is blocked in this environment by registry DNS `EAI_AGAIN`; full Vitest, semantic typecheck, production build and real PostgreSQL/Supabase RLS execution have not passed and remain unverified.

This is a source update and local verification bundle, not a production deployment or final approval.
