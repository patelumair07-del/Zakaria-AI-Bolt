# Zakaria AI v128 — Verified password-recovery account isolation

## Scope
This is the canonical successor to v127. The seven full-page main navigation tabs and forest-green/cream/gold design are unchanged. The static offline PWA shell is unchanged and does not supply live AI/chat/authentication.

## Production-impacting code changes
1. Password recovery now reads a bounded JSON response from Supabase Auth and validates that it contains a canonical user UUID. A 200/204 response without a proven identity no longer counts as confirmed completion.
2. Password recovery only removes old browser tokens when the confirmed recovered account matches the *currently stored* account. It preserves an unrelated logged-in account.
3. `updatePassword` returns the confirmed recovered account ID so the UI can make an identity-aware decision.
4. The React account panel no longer runs unconditional `clearStoredSession(); applySession(null)` after resetting an unrelated account's password. It ignores stale completions after account transitions.
5. Late sign-out completion in the React panel now compares the session generation. It cannot overwrite a newer account's UI state. Where a different valid account is found in browser storage it is preserved and displayed rather than forcibly signed out.
6. Added two new Vitest regression cases covering cross-account recovery and malformed server confirmation. Vitest has NOT been run here because the React/Vitest dependency tree is unavailable.
7. Added a dependency-free browser account API runtime harness containing 85 real checks (62 inherited and 23 new), including account A/B combinations, invalid/bare responses, 204 responses, response-size limits, HTTP errors, and storage-denied behaviour.
8. Registered the v128 runtime harness in `verify:offline` and npm scripts; updated a legacy source-structure check to enforce the new account-generation boundary rather than obsolete code wording.

These eight bullets group changes; they are not 100 user-facing features.

## Evidence produced locally
- Full offline regression: **289/289 suites, 105,006,256/105,006,256 assertions**. These include large inherited synthetic/stress suites and do NOT demonstrate full production readiness.
- v128 account API runtime harness: **85/85 assertions** (mock Supabase HTTP transport).
- Global TypeScript 5.8.3 **targeted strict semantic check** of account API and imported modules: PASS (temporary `ImportMeta.env` declaration used solely for this test; not shipped).
- Source TypeScript/TSX syntax scan: **154 files PASS**, does not replace an app-wide build.
- Release configuration: **18/18 PASS**; heuristics-only secrets scan PASS.
- `npm ping` failed with `EAI_AGAIN` DNS to `registry.npmjs.org`, so no dependency install, React/Vite production build, Vitest, Supabase live test, live Groq provider check, Netlify HTTPS deployment or Android PWA test was proven.

## Readiness
Planning estimates held from v127: IP 98.6%, PLR 55.5%. No independent assurance or increase based on mocked tests.

## Next real external gates
1. On a network-enabled GitHub runner, run `npm ci && npm run typecheck && npm test && npm run build && npm run verify:dist`.
2. Run real PostgreSQL migration tests including RLS against disposable PostgreSQL, then real Supabase Auth password recovery for both same-account and different-account flows.
3. Run Groq-backed Deen questions, source verification, safeguarding and CORS on HTTPS staging.
4. Publish approved draft preview and exercise service-worker install and offline behaviour on a real Android Chrome device.
5. Domain `zakaria.ai` is preferred but ownership and registration are not established; never treat as live.

Independent project, not officially endorsed by Zakaria Masjid.
