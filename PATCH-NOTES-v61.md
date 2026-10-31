# Zakaria AI v61 — citation reference binding

## Changed
- Hardened the shared chat citation validator so the human-readable Qur'an or hadith reference must identify the same record as the canonical retrieval URL.
- Qur'an metadata now requires the displayed reference to contain the same surah:ayah pair as the alquran.cloud URL.
- Hadith metadata now requires the displayed reference to contain the same recognised collection and hadith number as the Sunnah.com URL.
- Applied the same reference↔URL consistency check when parsing persisted review-queue source metadata.
- Updated property/stress tests to preserve meaningful valid-source coverage under the stricter contract.
- Added explicit regression checks for mismatched Qur'an and hadith references.

## Verification
- Offline: 10,150/10,150 assertions across 48 suites.
- Review workflow: 59/59 assertions.
- Source-security stress: 4,200/4,200 assertions.
- Valid-source property suite: 1,500/1,500 assertions.
- Syntax scan: 92 TS/TSX files, zero syntax diagnostics.
- Provider-response smoke: 20/20.
- Heuristic credential scan: pass.

## Still blocked / unverified
Semantic typecheck, Vitest and the Vite production build remain blocked because their dependency entrypoints are absent. Live Supabase/PostgreSQL, browser/device, accessibility, privacy/security, qualified Deen review and mosque approval are not established by these offline checks.
