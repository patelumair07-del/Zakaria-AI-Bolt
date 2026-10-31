# Zakaria AI v114 — canonical from v113

**Date:** 29 October 2026. This source is based **only** on `Zakaria-AI-v113-canonical-from-v112.zip`. It preserves Claude's merged safeguarding and account-deletion protections, the seven main pages, and the forest/cream/gold Zakaria-styled branding. It is an independent project, not an officially endorsed mosque service.

## Changes

1. `scripts/smoke-built-browser.mjs`: after a successful real `npm run build`, Chromium must mount Home **and each of the seven primary React routes**. It checks separate page heading, `tab-panel-*` identity, main landmark, a selected main navigation link, and chat opt-in disclosure. This stronger test runs in CI **after** the actual compiled build and cannot run without `dist/`.
2. `src/App.tsx`: full pages now expose named **regions**, rather than `role="tabpanel"`, because the seven main header destinations are navigation links, not ARIA tabs. Their existing route IDs and accessible names remain stable.
3. Updated `preview-seven-main-pages.html` to accurately describe the seven-step journey, seven-day planner, private reflections and five Start Here choices, with the existing logo and green/cream/gold theme. It continues to state that it is a non-live design preview.
4. Added `scripts/smoke-v114-preview-chromium.mjs`, which uses Chrome DevTools Protocol to inject the standalone preview into an `about:blank` Chromium page. This method avoids this sandbox's blocking of local HTTP navigation. It **really executes** the preview's inline JS and tests seven link clicks, mobile menu and theme switch. It does **not** run React/Vite or test a hosted website. Optional PNG snapshots can be produced with `ZAKARIA_PREVIEW_SCREENSHOT` and `ZAKARIA_PREVIEW_CREAM_SCREENSHOT`.
5. Added dependency-free `scripts/smoke-v114-seven-route-contract.mjs` (47 fixtures) and wired it to the offline suite; the real preview interaction test is wired to CI after the compiled browser test. Updated the old full-tabs regression for correct region semantics.

## Verification actually completed

- `npm run verify:offline`: **273/273 suites**, **105,005,591/105,005,591 assertions**. The very large assertion figure includes repeated synthetic stress cases. Not an independent security or Islamic-content audit.
- New compiled-route **fixture contract 47/47**. Compiled routes were **not actually mounted** because the React build could not run.
- Standalone preview Chromium **14/14 interactive checks** (injected HTML, not an HTTP page load), including desktop routes, mobile menu and theme. Two screenshots captured (forest/cream).
- `npm run syntax:scan`: **153** TypeScript/TSX files successfully syntax-transpiled (not full semantic typecheck).
- `npm run scan:secrets`: pass (heuristic source scan).
- `npm run verify:release-config`: **18/18** pass (source/config contract only).
- `npm ping`: failed with **EAI_AGAIN** on registry.npmjs.org.
- `npm ci --offline`: failed **ENOTCACHED** for `yallist@3.1.1`.
- `npm run build`: attempted, failed at TypeScript module/type resolution because required React/Vitest/Vite npm packages are unavailable. Generated no validated `dist/`.
- `npm run smoke:browser`: correctly **BLOCKED** on missing compiled `dist/`.
- **Not executed:** live Supabase/PostgreSQL, Groq provider integration, published HTTPS staging or verified official mosque event/parking/accessibility data, qualified scholarly review.

## Next owner action (network-connected CI)

1. Unzip this release or commit it as the sole canonical source. On Node 22 with network access run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist`, `npm run smoke:browser` (which now checks all seven dedicated routes).
2. Ensure real Chrome/Chromium is installed. Run `npm run smoke:v114-preview-chromium` separately as an independent static layout regression.
3. In an isolated disposable PostgreSQL project, run the guarded RLS/migrations and account deletion tests; confirm real Supabase recent-sign-in AMR semantics and database cleanup.
4. Deploy to a private HTTPS staging URL and use the revision-matching staging verification. Real user data, live mosque assertions, and public launch need additional review.

**Planning estimates:** IP 97.8% (+0.1 percentage point), PLR 55.5% unchanged. These are project-management estimates, not validated readiness. No public live site URL has been deployed or verified.
