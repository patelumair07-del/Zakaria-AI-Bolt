# Zakaria AI v40 — Knowledge Retrieval Hardening

Date: 26 October 2026

## Changes
- Hardened `retrieveKnowledge()` against unexpected runtime inputs even when callers are typed in TypeScript.
- Added a conservative maximum of 10 returned knowledge documents per query; non-finite limits use the default, and numeric limits are floored and clamped.
- Added fail-closed handling for unknown category values instead of allowing an invalid module lookup to throw.
- Capped the question text used for retrieval scoring at 2,000 characters to bound local processing work.
- Made equal-score ordering deterministic using document ID as a tie-breaker.
- Added four Vitest regression tests and four dependency-free provenance smoke assertions.

## Safety / product impact
- Existing verification and provenance checks remain in place before any document can be returned.
- No new Islamic content, citations, mosque facts, network endpoints, or credentials were added.
- The cap controls returned document count; it does not independently establish the relevance or scholarly correctness of any document.

## Verification completed
- `node --experimental-strip-types scripts/smoke-knowledge-provenance.mjs`: 12/12 passed.
- `node scripts/verify-offline.mjs`: 965/965 assertions across 41 dependency-free suites.
- `node scripts/syntax-scan.mjs`: 88 TypeScript/TSX files transpiled with zero syntax diagnostics.
- `node scripts/scan-handoff-secrets.mjs`: no disallowed `.env` files or recognised high-confidence key/token patterns detected (heuristic only).

## Still unverified / release blockers
- Full semantic TypeScript typecheck, Vitest run, and production build were not run because dependencies are not installed in this workspace.
- Browser/device/screen-reader testing and live provider/Supabase/database tests remain outstanding.
- Human scholarly, safeguarding, privacy, and mosque permission/endorsement reviews remain outstanding.

This remains an independent prototype for the Zakaria Masjid community in Dewsbury, not an official mosque service.
