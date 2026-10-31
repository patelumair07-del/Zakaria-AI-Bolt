# Zakaria AI v47 — release readiness

**Status: NOT READY FOR FINAL REVIEW.**

## Passing checks
- Dependency-free offline verifier: **3,000/3,000 assertions across 43 suites**.
- New source-validation property matrix: 1,500/1,500.
- Provider-response smoke suite: 20/20.
- Syntax transpilation scan: 89 TypeScript/TSX files, zero syntax diagnostics.
- Heuristic handoff secret scan: no disallowed `.env` files or recognised high-confidence credential patterns detected.
- ZIP archive integrity verified.

## v47 improvements
- Added 1,500 additional source-validator property/regression cases spanning allowlisted host/path boundaries, malformed path encodings, mandatory Qur'an provenance fields, valid label normalization and boundaries, and hadith URL/provenance constraints.
- Updated the aggregate runner to include the new suite and verify the reported suite count against each suite's actual summary.

## Release gates still open
- Run full Vitest, semantic TypeScript typecheck and production build in a controlled dependency-installed environment.
- Exercise the deployed Supabase Edge Function and configured AI provider end to end.
- Execute and verify migrations, authentication, RLS, deletion/recovery and saved-chat behavior against a test Supabase project.
- Complete real-browser and mobile checks, including keyboard and screen-reader accessibility; conduct privacy and security review.
- Obtain and record permissions for community materials and any eMasjid Live recordings; confirm whether the mosque authorises publishing local information. Do not imply endorsement before approval.
- Complete an editable reviewer handoff that allows proposed changes to be edited, discussed, accepted/rejected and versioned without auto-merging.

## Important interpretation
The 3,000/3,000 result means the included dependency-free regression assertions passed. It does not prove production correctness, privacy compliance, live service availability, hadith authenticity, scholarly approval or overall release readiness. All source links remain retrieval metadata and must not be presented as independent religious verification.
