# Zakaria AI v55 — release readiness

**Status: NOT READY for public deployment.** This is an independent prototype, not an officially endorsed Zakaria Masjid service unless separately approved. It must not be represented as an Imam, Mufti or substitute for qualified Islamic scholarship.

## v55 change

The Deen practice tools now support local JSON backup and restore for the current daily checklist, current dhikr selection/count and private reflection. Restore is previewed and requires confirmation; only these three practice-tool values are replaced, and daily values are dated as the current local day. The parser enforces a 32 KB limit, known task/preset allowlists, valid calendar dates, unique checklist values, bounded counts and a maximum 1,500-character reflection. A clear-all action is also confirmed.

The backup file itself can disclose personal reflections. The UI warns users to keep it private. Data is downloaded/imported locally; the feature does not add a server upload or include account data/saved chats.

## Verification and current total

- Dedicated backup/restore smoke suite: 28/28 passed.
- Full aggregate: **5,932/5,932 checks across 47 suites passed** in `zakaria-v55-offline-verification.log`. Review-document consistency is 12/12; provider response validation is 20/20.
- Syntax-only scan: 92 TypeScript/TSX files, zero syntax diagnostics (`zakaria-v55-syntax-scan.log`); this is not a semantic type-check.
- Credential scan passed its heuristic check (`zakaria-v55-secret-scan.log`); this is not proof that every secret or personal datum is absent.
- The release verifier is blocked (exit 2) because `typescript/bin/tsc`, `vitest/vitest.mjs` and `vite/bin/vite.js` entrypoints are missing. `npm run typecheck` fails with TS2688 errors for incomplete React/React DOM and other ambient types; `npm test -- --reporter=dot` cannot start because Vitest is not found; `npm run build` fails during TypeScript setup before Vite runs. A focused TypeScript compile of `src/features/deen-practice/backup.ts` passes with an explicit empty `typeRoots`, but does not type-check the React component or the full app.

## Still required before release

1. Complete dependency install; successful semantic typecheck, full Vitest and production build.
2. Execute Supabase migrations and RLS tests against a disposable PostgreSQL/Supabase instance, including reviewer permissions, rate limits, account lifecycle and cross-user isolation.
3. Validate live provider, Qur'an/hadith source retrieval and Zakaria official-source parsers without inventing current details.
4. Browser/mobile testing of the backup controls, full keyboard/screen-reader accessibility, and download/restore/cancel/invalid-file cases.
5. Independent security, privacy, safeguarding and qualified Islamic-content review.
6. Written permission for relevant community material and approval from an authorised mosque representative before presenting local information as official.
7. Deployment with monitoring, backup, rollback, incident response and named ownership.

A passing dependency-free smoke suite does not close these gates.
