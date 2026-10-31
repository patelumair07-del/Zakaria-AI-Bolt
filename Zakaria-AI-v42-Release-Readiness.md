# Zakaria AI v42 — Release readiness

**Status: Development prototype; not ready for public release or final review.**

## Completed in v42
- Corrected Rida provenance gating so independently official Rida school sources are not accidentally rejected by the general category provenance equality check.
- Kept the policy strict: Zakaria-host records require `official-zakaria`; Rida school/nursery sources require `official-rida` and an allowlisted hostname; non-Rida categories retain exact provenance matching; HTTPS, source reference, review date, and verified/approved checks remain required.
- Added a retrieval-focused regression test and offline source guard assertions.

## Verified
- `node scripts/verify-offline.mjs`: 967/967 assertions across 41 suites passed.
- `node --experimental-strip-types scripts/smoke-knowledge-provenance.mjs`: 14/14 passed.
- `node scripts/syntax-scan.mjs`: 88 TypeScript/TSX files transpiled with zero syntax diagnostics.
- `node scripts/scan-handoff-secrets.mjs`: heuristic scan passed.
- ZIP archive integrity checked after packaging.

## Still outstanding
1. Install dependencies successfully, then run the full Vitest suite and semantic TypeScript check.
2. Complete a production build and fix all build/type errors.
3. Run and verify migrations against PostgreSQL/Supabase; review RLS, deletion, account recovery, retention, and access controls.
4. Verify live edge function and AI provider integration, citation/source passthrough, timeout/rate-limit handling, and no secret leakage.
5. Validate every Islamic source and hadith grading with qualified reviewers; review scope boundaries and escalation behavior.
6. Verify any mosque-specific information directly with authorised Zakaria Masjid representatives. Do not imply official endorsement or use unapproved recordings.
7. Conduct manual mobile, keyboard, screen-reader, privacy, and safeguarding testing.
8. Complete a reviewer handoff workflow that permits suggestions and edits, with explicit accept/reject decisions, version history, and no automatic merging.

## Final review rule
Do not send the project for final review until the project is feature-complete, release gates are addressed, known blockers are documented, and the editable review package is ready. Human scholarly, safeguarding, privacy, and mosque-authority sign-off will still be required; code completion alone cannot substitute for those approvals.
