# Zakaria AI v55 — local Deen practice backup and restore

Date: 26 October 2026

## User-facing improvements

- Added downloadable JSON backup for the current Deen checklist, dhikr counter and private reflection.
- Added size-limited import with strict JSON/schema validation, known checklist/preset allowlists, canonical dates, unique checklist tasks and numeric bounds.
- Added a preview step before restore. The imported file does not mutate local data until the user confirms; restoration replaces only these three tool values and re-dates the daily checklist/count to the current local day.
- Added a confirmed clear-all action for the three practice-tool values stored by this browser.
- Made the privacy boundary explicit: the backup is downloaded locally, can contain sensitive reflections, and does not include account data or saved conversations.
- Added 25 meaningful dependency-free parser/UI/source-contract checks; did not inflate an unrelated suite.

## Verification scope

`node scripts/smoke-deen-backup-restore.mjs` passed 25/25 checks. This suite verifies parser behaviour and UI source contracts, not the rendered browser download/import flow. The full dependency-free suite is recorded separately. Full semantic typecheck, Vitest and production build remain subject to whether complete dependency entrypoints are available in this environment. Live Supabase/PostgreSQL, browser, mobile and accessibility checks are separate release gates.
