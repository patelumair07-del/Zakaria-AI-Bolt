# Zakaria AI v47 — 3,000 offline regression assertions

## What changed
- Added `scripts/smoke-source-validation-property-matrix.mjs` with 1,500 deterministic property/regression checks focused on source trust boundaries.
- The new matrix checks 400 combinations of non-allowlisted hosts and URL shapes, 400 malformed Qur'an-path combinations, 300 Qur'an provenance mutations, 200 valid source-label boundary/normalization cases, and 200 hadith path/provenance cases.
- Registered the new matrix in `scripts/verify-offline.mjs`; the aggregate harness now reports **3,000/3,000 assertions across 43 suites**. The aggregate is computed from the suite outputs and each suite must match its expected count.
- Existing user-facing citation wording continues to treat Qur'an/hadith source metadata as retrieval-only, not as independent scholarly authentication.

## Verification evidence
- `node scripts/verify-offline.mjs`: **3,000/3,000** across 43 suites.
- `node --experimental-strip-types scripts/smoke-source-validation-property-matrix.mjs`: 1,500/1,500.
- `node --experimental-strip-types scripts/smoke-provider-response-validation.mjs`: 20/20.
- `node scripts/syntax-scan.mjs`: 89 TypeScript/TSX files transpiled with zero syntax diagnostics.
- `node scripts/scan-handoff-secrets.mjs`: no disallowed `.env` files or recognised high-confidence credential patterns detected by the heuristic scan.
- ZIP integrity tested with `unzip -t`.

## Limits
The 3,000 count is a dependency-free offline assertion count, not a claim that 3,000 independent real-world scenarios or all release gates have passed. It does not replace full Vitest, semantic typechecking, a production build, browser/mobile testing, live AI provider and Supabase integration testing, database/RLS testing, or independent privacy/security review. The secret scan is heuristic. Retrieval-only metadata does not establish religious authenticity or scholarly approval.
