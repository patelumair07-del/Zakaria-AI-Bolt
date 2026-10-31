# Zakaria AI v43 — release readiness

**Status: NOT READY for final external review or public release.**

## Completed in v43
Canonical URL validation now rejects source strings that URL parsing would otherwise normalize, such as explicit default ports. Three additional dependency-free checks cover non-canonical URLs, invalid/oversized metadata, and preserving a valid answer when optional source metadata is untrusted.

## Current verification evidence
- Offline safety/source suite: 970/970 assertions across 41 suites.
- TypeScript/TSX syntax transpilation scan: 88 files, zero syntax diagnostics.
- Provider source-validation smoke suite: 16/16 checks.

These are useful checks but are not substitutes for the full test/build/deployment matrix.

## Still blocking final review
- Run Vitest and semantic TypeScript typecheck in an environment with dependencies installed.
- Produce and inspect a production build.
- Verify live Edge Function → provider → source metadata → chat UI end-to-end with safe test credentials and real responses.
- Verify database migrations, authentication, persistence, account deletion/recovery, rate limits, and error paths.
- Manual mobile, keyboard, screen-reader, privacy, and security testing.
- Confirm source permissions and approved mosque facts before presenting any Zakaria-specific information as official.
- Prepare the promised editable review handoff with proposed changes, reviewer edits, accept/reject decisions, and version history. Do not merge reviewer changes automatically.

## Product guardrails
Islam/Deen-only scope; no invented mosque facts, prayer times, announcements, Qur'an text, hadith, or citations. Distinguish retrieval from scholarly authentication. Personal rulings should be referred to qualified scholars. Do not imply Zakaria Masjid endorsement without permission.
