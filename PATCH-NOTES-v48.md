# Zakaria AI v48 — 50% regression-suite expansion

## Summary
- Expanded the dependency-free verification suite from 3,000 to 4,500 passing assertions (+50%).
- Added `scripts/smoke-source-validation-valid-property-matrix.mjs` with 1,500 distinct positive-path checks: 750 canonical Qur'an translation records and 750 canonical hadith retrieval records.
- Added the new suite to `scripts/verify-offline.mjs`; aggregate totals are calculated from suite results and expected counts rather than manually reported.
- Included the two static preview HTML fixtures required by the existing preview smoke tests.

## Verification run
- Offline verifier: 4,500/4,500 across 44 suites.
- Provider response smoke tests: 20/20.
- Syntax scan: 89 TS/TSX files, zero syntax diagnostics (not a semantic typecheck).
- Handoff secret scan: no disallowed `.env` files or recognised high-confidence credential patterns detected (heuristic only).
- ZIP integrity check: passed.

## Important limitation
This is not 4,500 independent live end-to-end product tests. The new matrix exercises the shared source-metadata parser with varied canonical positive inputs. These checks do not authenticate religious interpretations, establish hadith grades, or verify live network/provider behaviour. Full Vitest, semantic typecheck, production build, live provider/Supabase, database security, browser accessibility/privacy, and community-permission gates remain outstanding.
