# Zakaria AI v72 — continuation handoff

**Project source:** This ZIP is a new copy made from v71, with v72 patches. It does not update a deployed website or an upstream Git repository. Do not mistake the HTML standalone design preview for a live React application.

## Changed files

- `src/features/public-rest-client.ts` — byte-limited shared JSON reader
- `src/features/account-api.ts` — bounded auth/profile/deletion JSON
- `src/features/review-proposals-api.ts` — bounded review queue JSON
- `src/features/saved-conversations-api.ts` — bounded conversation JSON
- `src/features/community-alerts-api.ts` — bounded announcements JSON
- `src/features/dashboard/timetable-sync.ts` — endpoint-tied v2 cached snapshots
- `src/features/dashboard/dashboard-engine.ts` — timestamp ordering
- `src/components/JamaatDashboard.tsx` — non-certifying UI labels
- `src/features/dashboard/dashboard-engine.test.ts`, `src/features/community-alerts-api.test.ts` — updated Vitest cases (not run)
- `scripts/smoke-timetable-sync.mjs`, `scripts/smoke-dashboard-engine.mjs`, `scripts/smoke-v72-public-json.mjs`, `scripts/verify-offline.mjs` — new/updated executed regressions

## Actual completed verification

`node scripts/verify-offline.mjs` — 10,001,500/10,001,500 assertions, 76/76 suites. See standalone test log. `tsc` focused bundler-mode check for changed API/dashboard modules — passed with temporary `ImportMeta` declarations. Syntax scan and heuristic credential scan — passed.

## Real release gates to finish (when infrastructure is available)

1. Install **locked** npm dependencies; run `npm run typecheck`, `npm test`, `npm run build`, then browser smoke against `dist`.
2. Run migrations in a disposable PostgreSQL test database, especially the review draft and saved chat quota triggers and concurrent inserts. Verify RLS using user, reviewer and outsider sessions.
3. Set up staging Edge functions, test genuine provider errors/cancellation, mock network failures and check logs without private answer leakage.
4. Have the local mosque confirm authorised source domains, date formats, timetable publication rules, announcements and a review contact. The app cannot make this assertion itself.
5. Obtain independent Islamic content/safeguarding approval. Confirm family/child protections on the server, not solely in the frontend.
6. Test mobile, keyboard, screen reader and Urdu layout with real compiled assets. Monitor incidents and establish rollback/deletion procedures.

**Use the ZIP for development/testing only.** Progress scores are estimates and should not be used as public claims of independent safety or religious certification.
