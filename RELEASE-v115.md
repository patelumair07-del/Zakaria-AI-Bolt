# Zakaria AI v115 — canonical from v114

**Date:** 29 October 2026. This archive is based solely on `Zakaria-AI-v114-canonical-from-v113.zip`. No other codebase was merged or substituted. The seven main tabs, existing deeper feature pages, forest/cream/gold brand and Claude-origin safeguarding/account-deletion improvements remain in place. Independent concept, **not an officially endorsed Zakaria Masjid service**.

## Changes in this source

1. Added `src/features/privacy/page-lifecycle.ts`: the app clears temporary privacy-sensitive browser state on `pagehide` and again on BFCache `pageshow.persisted`. It deliberately does **not** clear on ordinary tab switching or single-page navigation.
2. `src/App.tsx`: on leaving the document, the app aborts and clears current chat through the existing `clearChat` function (including history-sharing consent and input), clears the private reflection, session-only study steps and weekly study choices. Previous `handleAuthSessionChange` account isolation remains intact.
3. `src/App.tsx`: after a user-initiated page change or browser Back/Forward navigation, focus moves to the mounted `#main-content` landmark (`tabIndex={-1}`, `preventScroll:true`) so keyboard/screen-reader navigation reaches the newly selected page. Initial page load deliberately does not hijack focus.
4. Refined `PrivateReflectionWorkspace` and `HelpAndPrivacy` text to disclose document-exit/BFCache clearing while distinguishing it from switching between the seven internal main pages. Private copy/export remains **explicit** and unencrypted when chosen; clipboard and downloaded files are not automatically cleared.
5. Added `scripts/smoke-v115-private-page-lifecycle.mjs` with 42 functional mocked-event and source-integrity checks; integrated into npm scripts, full offline suite and CI. Updated one old reflection test's wording expectation without reducing the test count.

## Verification completed in this environment

- **274/274 offline suites, 105,005,633/105,005,633 assertions**. Huge assertion figure includes repetitive deterministic stress cases, not independent security assessments.
- **42/42 new v115 checks**, including functional event listener setup, page-exit, BFCache restore, same-page continuity, cleanup and strict-mode replay.
- `tsc --noEmit --strict --target es2022 --lib es2022,dom src/features/privacy/page-lifecycle.ts` passed for the new module (NOT the full React project typecheck).
- **154** TypeScript/TSX syntax checks passed. Secret heuristic scan passed. Release configuration **18/18** passed.
- Existing standalone preview's real Chromium interactions **14/14** passed (preview only; does not execute compiled React).
- `npm ci --offline` FAILED: uncached `yallist@3.1.1`. Actual `npm run build` FAILED at missing React/JSX/Vite/Vitest declarations. The real compiled-app Chromium smoke correctly BLOCKED due to no `dist/`. Browser focus/React behavior remains to be verified after successful build.
- **Not performed:** deployed Supabase/Auth, database cascade and RLS, live AI provider, published HTTPS staging URL, human-approved mosque facts/scholarly sign-off.

## Follow-up on a network-connected runner

1. Commit exactly this ZIP's sources (retain the current lockfile) into the canonical repo; run `npm ci` using trusted registry and Node 22, then `npm test -- --reporter=dot`, `npm run typecheck`, `npm run build`, `npm run verify:dist`, `npm run smoke:browser`.
2. In a real browser navigate between two main pages and verify that Tab/Shift+Tab and assistive technology move to the new page's main landmark; check history Back/Forward and page leave/return BFCache flows. Confirm no unexpected focus on initial page load.
3. On a separate disposable database, run approved migration/RLS tests and confirm fresh-Supabase sign-in AMR semantics and deletion cleanup.
4. Deploy to a private HTTPS staging URL with current Git SHA, then run existing staging checks. Do not enable real users or call it a live official masjid website until security, content and operational review are complete.

**Planning estimate:** implementation progress **97.9%** (+0.1pp from v114), production launch readiness **55.5%** unchanged. Estimates are not externally validated.
