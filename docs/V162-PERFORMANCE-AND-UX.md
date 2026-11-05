# Zakaria AI v162 — faster initial pages and accessible navigation

**Branch:** `zakaria-v158-privacy-navigation-release-qa` (draft PR #20), based on PR #19. No merge or deployment.

## What changed in the production React app

1. **Lazy-load seven secondary views:** ChatSection, StudyNotebook, CommunityHub, JamaatDashboard, SurahPractice, OriginalVisionLibrary and UnifiedProjectHistory. The Vite chunk graph loads these after the relevant page is requested. Home's initial app shell stays usable without importing these large feature views.
2. **Account/session continuity:** AccountPanel, StudentStudyHub, manual reminders and the App-owned chat/privacy state stay mounted outside the dynamically loaded page's Suspense/Error Boundary. Navigation still uses the seven main destinations plus existing tools. No forced account sign-outs on tab switches.
3. **Recover from interrupted chunk loading:** `PageLoadBoundary` shows an accessible error instead of crashing the whole app if a route fails to load. Its button returns to Home without automatically resending potentially sensitive chat questions.
4. **Improved in-app discovery:** FeatureDirectory now offers topic filtering, its existing local browser search, live result count, empty state and a fully functional Clear filters button. Filters do not send searches over the network.
5. **Accessibility and mobile:** Status messages for loading/error, keyboard focus indication, native filter controls with 44px minimum target sizes, responsive fallback layouts and reduced-motion adjustments.

## Measured reduction (real Vite production build)

The verified previous v161 single entry was **641.16 kB / 182.29 kB gzip**.

The first v162 CI build at commit `566c48ef6171a7e4f21724f4db1aa0b1ab56650f` generated:

| JS asset | Uncompressed size | Gzip |
| --- | ---: | ---: |
| Initial `index` entry | 506.33 kB | 156.13 kB |
| ChatSection chunk | 26.03 kB | 9.03 kB |
| StudyNotebook chunk | 9.21 kB | 3.26 kB |
| CommunityHub chunk | 12.03 kB | 3.99 kB |
| JamaatDashboard chunk | 12.11 kB | 4.41 kB |
| SurahPractice chunk | 2.26 kB | 1.14 kB |
| OriginalVisionLibrary chunk | 27.51 kB | 4.21 kB |
| UnifiedProjectHistory chunk | 49.36 kB | 5.32 kB |

**Initial JavaScript entry saved ≈134.83 kB (21.0% uncompressed)** compared with v161. This is *not* a measured 21% reduction in page-load time; other chunks are fetched when their features are opened.

To repeat on a fresh compiled build:

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run verify:dist
npm run perf:bundle
npm run smoke:browser
```

`npm run perf:bundle` outputs `artifacts/zakaria-bundle-v162.json` and `artifacts/zakaria-bundle-v162.md`. General GitHub CI archives these files as `zakaria-v162-internal-bundle-audit` for 14 days.

## Known limitations and release blockers

- **Offline:** The installed service worker pre-caches the initial React app shell, not every new lazy-loaded screen. Individual secondary pages may require a first visit while online before opening offline. Do not promise full offline access to all pages.
- **Browser:** Test actual phone hardware and slow/mobile networks before making broad speed claims. The build-size measurement alone does not establish Core Web Vitals.
- **Release:** No evidence of a public shareable Bolt link, live Supabase user-isolation acceptance, authorised paid AI provider traffic, religious content/source approval, committee approval or production deployment. Keep the independent-prototype disclaimer.
- **Stats:** The 7 primary page definitions and 220 scope items are not equivalent to completed features; IP and LPR remain unmeasured. Keep internal graphs off the public site.

This is an additive, reviewable development improvement. It does not overwrite the older `main` branch, merge PR #19, or publish a website.
