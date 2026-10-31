# Zakaria AI v59 — Source security regression expansion

- Added `scripts/smoke-source-security-stress.mjs` with 4,200 individually evaluated source-metadata assertions: 1,400 canonical Quran/hadith link acceptance tests; 1,400 query/fragment tampering rejections; and 1,400 citation label/provenance boundary and forgery checks.
- Registered the new suite in `scripts/verify-offline.mjs` (48 suites).
- Added no automatic claim that a valid source URL independently authenticates hadith or scholarly guidance. Checks cover parser input contract, not religious correctness.
- Offline suite: 10,145/10,145 assertions across 48 suites. Source stress suite: 4,200/4,200.
- Syntax scan: 92 TS/TSX transpiled, zero syntax diagnostics. Heuristic secret scan: pass. Provider-response smoke: 20/20.
- **Blocking:** production build, semantic typecheck, Vitest require missing packages. No live Supabase/RLS, mosque-approval, browser/mobile, or scholarly review claims.
