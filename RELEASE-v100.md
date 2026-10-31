# Zakaria AI v100 — dedicated feature tabs

Date: 29 October 2026

## Scope
- Reorganised 18 existing learning, chat, Deen-tool, mosque, community, personal and source-review views into **independent full-page tabs** in 6 main groups.
- Replaced all-at-once stacked main view with a homepage directory of navigation cards.
- Added category tabs, sub-tab navigation, keyboard shortcuts, tab/tabpanel roles, selected-tab semantics, focus indicator and responsive mobile overflow.
- Added shareable `#/tab/<id>` navigation, popstate and hashchange restoration, safe fallback and selected legacy anchors.
- Preserved App-level chat messages, privacy-history consent, answer mode and study bookmarks when changing views.
- Kept `AccountPanel` mounted in an inaccessible, hidden panel outside its active tab so session changes remain effective. Other unselected feature views do not mount background third-party requests.
- Added `scripts/smoke-v100-full-tabs.mjs`, offline verification registration and a dedicated CI smoke step.

## Evidence
- v100 full tab navigation: 53/53 offline assertions passed.
- - Saved conversations open the Chat tab after loading, with earlier-message sharing consent reset off.
- Full offline verification: 257 suites / 105,004,619 assertions passed (including repeated stress/property checks).
- Navigation registry strict isolated TypeScript semantic check: passed (global TypeScript 5.8.3, no frontend framework loaded).
- TypeScript/TSX syntax scan: 129 source files passed (syntax only).
- Dependency-free global regression and release scans are in separate logs.
- **BLOCKED**: `npm ci --offline` fails because the locked npm package yallist-3.1.1 is not available in the local cache. This environment cannot build the compiled React/Vite app or run full Vitest/browser QA.
- No live Supabase migrations, RLS audit, deployed staging, Groq or Qur'an/Hadith external service validation.

## Release status
**Not ready for public launch.** Last v99 planning estimates: implementation 94.4%, production launch readiness 55.5%. Navigation work modestly advances UI implementation, not proven production readiness. Qualified Islamic content review, independent privacy review and mosque permissions are outstanding.

## Reviewer instructions
Unzip the source, read `docs/V100-FULL-PAGE-TABS.md`, install dependencies using `npm ci` in a network-enabled development environment, run `npm run verify:offline`, `npm run typecheck`, `npm test`, `npm run build`, `npm run smoke:browser` and the release/staging gates. Inspect every tab manually on desktop and mobile, especially URL navigation, session preservation, password reset, and chat privacy consent.
