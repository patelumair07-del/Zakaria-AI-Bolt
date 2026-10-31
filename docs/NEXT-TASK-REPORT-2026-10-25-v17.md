# Zakaria AI next-task report — v17 patch

Date: 25 October 2026

## Completed in this pass

- Removed a duplicated `classifyPossibleSafeguardingDisclosure` import in `supabase/functions/zakaria-ai-chat/index.ts`. This is a source-level TypeScript compilation risk that a transpile-only syntax scan does not necessarily detect.
- Scanned TypeScript/TSX/JavaScript source files for duplicate identical import statements; none remain after the fix.
- Re-ran dependency-free verification: **810/810 assertions across 31 suites passed**.
- Re-ran syntax scan: **87 TypeScript/TSX files transpiled with zero syntax diagnostics**.
- Re-ran heuristic secret scan: passed; this is not a guarantee that every secret is absent.

## Still blocked / not claimed as passed

- Full `npm ci`, TypeScript semantic typecheck, Vitest suite, and production build: dependency install previously timed out because registry DNS/network access failed (`EAI_AGAIN`).
- Browser end-to-end checks, live official mosque timetable/events checks, deployed Supabase integration, database/RLS migration tests, and independent safeguarding review.
- This patch does not make the app production-ready. Keep safeguarding classifier disabled by default and do not represent the bot as monitored by mosque staff.

## Next sequence

1. On a network-enabled machine, run `npm ci` from the project root without altering the lockfile.
2. Run `npm run verify:offline`, `npm run syntax:scan`, `npm run scan:secrets`, `npm run typecheck`, `npm test`, and `npm run build`; preserve each exit code and log.
3. If those pass, test migrations against a disposable local Supabase/PostgreSQL instance, never production.
4. Run browser flows for Islamic-only scope, citations, sign-in/session isolation, account deletion/recovery, and mobile layout.
5. Ask a named Zakaria safeguarding lead to run their private holdout prompts and review escalation wording. Do not ask them to share real case details.
6. Verify the current official timetable/events sources against the actual live site and record failures as unavailable rather than inventing data.
