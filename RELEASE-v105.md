# Zakaria AI v105 — Practical page usability and privacy

**Date:** 29 October 2026  
**Status:** Editable source development release. **Not** a certified or officially endorsed mosque chatbot.

## Layout unchanged

The requested seven main tabs remain **Daily reflection**, **Your journey**, **Ask Zakaria AI**, **Explore**, **How it works**, **Community**, **Start here ↗**. No extra top-level tabs were added. Existing secondary tools remain accessible from Explore/mobile navigation. The forest-green, cream and gold look is unchanged.

## What changed

- **Daily reflection:** Draft now lives in App-managed temporary memory rather than in a component that disappears when changing tabs. The chosen reflection prompt also survives page switches.
- **Privacy lifecycle:** Refresh or closing the page clears the draft. Signing out or switching accounts clears it even if the tab remains open. The draft is not included in chat or automatic backups, and is never written to browser storage.
- **Explicit export:** Optional **Copy by choice** and **Download .txt** controls. Export text has an unverified-personal-note heading; filename contains only the date, not user writing. Text export is **unencrypted** and users are warned to handle or delete it safely. The Blob URL is revoked after use.
- **Help & Privacy:** New FAQ explains temporary memory, account-switch cleanup and local export limitations.
- **Regression protection:** 53 focused checks, strict semantic TypeScript verification of the new helper and inclusion in offline verification and CI.

## Verification in this workspace

- Offline tests: **263 / 263 suites, 105,005,013 / 105,005,013 assertions passed** (includes prior repeated synthetic stress cases).
- New focused v105 checks: **53 / 53 passed**.
- Revalidated prior v104 page features: **76 / 76 passed**.
- Syntax scan: **149 / 149 TS/TSX files** transpiled with zero syntax errors, **not** a complete semantic typecheck.
- Strict semantic TypeScript check: new `src/features/daily-deen/reflection-draft.ts` **passed**, not the entire React project.
- Static release configuration checks: **18 / 18 passed**; heuristic secret-pattern scan passed.
- **Not verified:** React/Vite production build, full TypeScript project, Vitest, compiled-browser interactions, PostgreSQL RLS, live Supabase/Groq, source/religious editorial review or deployed HTTPS staging. These blockers are material.
- npm registry name resolution failed (`EAI_AGAIN`) in this workspace; dependencies could not be restored. The earlier missing `yallist` cache entry remains unresolved.

## Actionable next steps to raise PLR

1. Unzip on an internet-connected machine with Node.js 22 or newer. Use `npm ci` to restore the exact lockfile dependencies.
2. Run `npm run typecheck && npm test && npm run build && npm run verify:dist` and address any failures. Do not infer these from syntax-only success.
3. Test all seven primary screens in compiled desktop/mobile Chromium. In Daily Reflection type a draft, navigate to Community then back, verify draft/prompt persist; refresh and confirm it clears; sign out and confirm it clears. Copy and download only on deliberate clicks.
4. Deploy to private HTTPS staging, configure approved browser origins and service secrets, apply reviewed Supabase migrations, and test isolated accounts, RLS and provider cost quotas.
5. Obtain independent qualified Islamic source and safeguarding reviews, and mosque-specific publication/branding approval before public launch.

## Progress estimates

Implementation progress (IP): **96.8%** (previous 96.5%).  
Production launch readiness (PLR): **55.5%** (unchanged; there is still no passing compiled or deployed application evidence).

Both percentages are project-planning estimates, not independently certified measurements.
