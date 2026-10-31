# Zakaria AI v45 — release readiness

**Status: NOT READY FOR FINAL REVIEW.**

## Completed in v45
- Complete retrieval-only provenance required for Qur'an translation source metadata.
- Malformed or contradictory optional source metadata is dropped without discarding otherwise valid answer text.
- Regression tests and dependency-free checks updated.

## Evidence
- Offline suite: 975/975 assertions across 41 suites.
- Provider validation smoke: 20/20.
- Syntax scan: 89 TypeScript/TSX files, zero syntax diagnostics.
- Heuristic secret scan passed its limited pattern checks.

## Remaining release blockers
- Install dependencies in a controlled environment; run full Vitest, semantic TypeScript check and production build.
- Exercise deployed Supabase Edge Function and live AI-provider requests end-to-end.
- Verify actual retrieval, citations and UI display against authoritative sources.
- Execute migrations and test authentication, row-level security, account deletion/recovery and saved conversations in a test project.
- Complete manual mobile, keyboard, screen-reader, accessibility, privacy and security reviews.
- Confirm source permissions and mosque approval for any local/community content. No official endorsement is implied.
- Keep the final reviewer handoff editable with proposed changes, accept/reject tracking and version history; do not send for final review until all release gates are evidenced.

The offline suite is useful evidence but is not a substitute for any of the release gates above.
