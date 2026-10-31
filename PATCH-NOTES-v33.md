# Zakaria AI v33 patch notes

Changes from v32:
- Fixed the stale website-preview smoke-test regex to match the current disclosure banner.
- Corrected a stale smoke-test assertion: the standalone preview does use browser storage for demo theme/language preferences and learning progress; the test now documents that actual behaviour rather than claiming storage is absent.
- Added a dashboard smoke assertion for the Friday-only Jumu’ah card condition.
- Chat retries now reuse the original topic-scope and secondary safeguarding decision instead of reclassifying the same message.
- When the provider is not configured and the demo fallback is used, the response now begins with a visible offline/prototype warning.
- Added `.env.example` documenting client configuration and server-side secrets that must be configured in Supabase, not exposed to the browser.
- Clarified in the standalone preview that its Urdu toggle is a preview-only demonstration; the actual app does not yet support Urdu.

Checks executed in this environment:
- `node scripts/smoke-website-preview.mjs`: 31/31 assertions passed.
- `node --experimental-strip-types scripts/smoke-dashboard-engine.mjs`: 15/15 assertions passed.
- `node scripts/syntax-scan.mjs`: 87 TypeScript/TSX files transpiled with zero syntax diagnostics.
- `node scripts/scan-handoff-secrets.mjs`: no disallowed `.env` files or recognised high-confidence key/token patterns detected (heuristic only).

Not verified: npm install, TypeScript semantic typecheck, full Vitest suite, production build, PostgreSQL migrations, Supabase deployment, browser/screen-reader behaviour, or live API integrations. `node_modules` was not present. Do not treat v33 as launch-ready until these are tested.
