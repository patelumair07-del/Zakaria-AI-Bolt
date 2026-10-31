# Zakaria AI v42 — Rida provenance correction

## Change
- Fixed a fail-closed provenance check that contradicted its own Rida-specific rules: the global category-to-provenance equality check rejected `official-rida` records before the allowlisted school-domain branch could run.
- Rida-category records can now carry either `official-zakaria` provenance when the source is the official Zakaria Masjid website, or `official-rida` provenance when the source is one of the explicitly allowlisted Rida school/nursery domains.
- Other categories still require the exact configured provenance. Rida text-only source references remain rejected, HTTPS remains mandatory, and official Rida hosts remain allowlisted.
- Added a retrieval regression test for the Rida Boys High School record and two dependency-free source-guard checks.
- Updated the offline verifier's expected assertion count.

## Verification
- Dependency-free offline suite: 967/967 assertions across 41 suites passed.
- Knowledge provenance smoke test: 14/14 passed; it validated metadata/source guards for 39 shared knowledge records.
- Syntax scan: 88 TypeScript/TSX files, zero syntax diagnostics.
- Secret scan: no disallowed `.env` files or recognised high-confidence credential patterns found (heuristic only).
- Full Vitest suite, semantic TypeScript check, production build, live provider/database integration, and browser/manual accessibility testing have not been completed in this pass.

## Review status
Not ready for final human review. Continue development and close the release blockers first. The eventual review handoff must allow the reviewer to suggest and edit proposed changes before acceptance; nothing should be auto-merged or treated as approved merely because it was suggested.
