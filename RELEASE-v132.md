# Zakaria AI v132 — reviewed website, source-check workspace and navigation upgrades

**Date:** 30 October 2026  
**Exact canonical parent:** `Zakaria-AI-v131-COMPLETE-SOURCE.zip` (merged v129 source lineage). This release does not switch to an older fork.

## Real website inspection and changes

1. Rendered the full seven-page **installable HTML website in actual headless Chromium**, checked home and daily reflection on desktop/mobile, navigated every tab and opened Explore's source review form. Also ran separate Chromium interaction checks on the **downloadable single-file HTML**. The tests inject the reviewed HTML into a local blank tab because navigation to localhost is restricted here; these are **real browser DOM/interaction tests**, not claims of a working React build or installed service worker.
2. Fixed repetitive self-referencing masthead buttons on all seven internal pages in both HTML editions and in the React `PageMasthead` component. React's Explore page now offers a direct link to the existing full source-review tool.
3. Added an interactive, in-memory **source-review workspace** to the static Explore page. It records source type, exact claimed reference, five voluntary checklist steps and notes, prepares an explicitly **unauthenticated** review, permits a deliberate unencrypted `.txt` export and clears on page exit/BFCache restore. Editing invalidates any prepared export. It never fetches, grades, authenticates or fabricates scripture, hadith or local mosque information.
4. Added an accessible direct jump from Explore's hero, sticky-header anchor offset, page-specific hero accent treatments, improved dark-mode text/input placeholder contrast, responsive source fields and reduced-motion support. The desktop/mobile source-review screenshots were captured from Chromium; the standalone HTML styling was independently corrected and retested.
5. Advanced the public static PWA cache to `zakaria-static-offline-v132`, regenerated exact SHA-256 fingerprints for the 5 versioned public assets and rebuilt the strict eight-file static ZIP. No personal inputs are cached.
6. Added `scripts/smoke-v132-ux-source-review.mjs` (35 source-contract assertions) into the offline runner and CI, updated only the old tests' now-obsolete v129 title/cache expectations, preserving their functional and security assertions. Expanded the real Chromium preview harness for source-review, privacy, XSS-safe display, CTA self-loop and mobile-overflow checks.

## Verification actually performed

| Check | Outcome | Meaning and limitations |
|---|---|---|
| Full dependency-free offline runner | **297/297 suites, 105,006,615/105,006,615 reported assertions** | Includes ~105 million repeated/synthetic boundary cases, NOT 105 million scholarly reviews |
| New v132 source/UX contracts | **35/35 passed** | Exact content, cross-edition parity, fingerprint, privacy and non-fabrication checks |
| Installable HTML in Chromium | **35/35 passed** | Actual DOM/interaction tests; service-worker installation not tested |
| Downloadable standalone HTML in Chromium | **33/33 passed** | Tested separately; no live React app involved |
| Prior 100-point source audit | **100/100 passed** | Release source contracts, not a live security audit |
| Release config | **18/18 passed** | No staging proof |
| TypeScript syntax scan | **158 TS/TSX files, no syntax diagnostics** | No full semantic project typecheck |
| Heuristic secret-pattern scan | **Passed** | Does not prove exhaustive secret absence |
| Public static package | **Passed SHA-256 / ZIP integrity** | Eight public files only; not an app-store package |
| Locked npm install | **FAILED / BLOCKED (`yallist@3.1.1` not cached)** | React/Vite build, Vitest and full typecheck could not run |
| Real Supabase, Groq, HTTPS staging, PWA offline reload | **Not verified** | No credentials, remote deployments or production operations used |

## Project progress bars (planning, not certification)

- **IP (historical user-tracked implementation estimate): 99.2%**, carried forward from earlier editorial work. Not increased simply for UI edits.
- **PLR (historical production-launch-readiness estimate): 55.5%**, unchanged because there is still no successful locked React build, real database/auth/provider validation or private HTTPS staging evidence.
- **Dependency-free test suite pass rate: 100% (297 of 297)**, a narrow verified metric, not production readiness.

## Remaining important work

- On a network-connected pinned Node 22 runner: `npm ci`, full TypeScript/Vitest, `npm run build`, compiled real Chromium tests and a real hosted service-worker offline reload.
- Only in an operator-approved **disposable staging Supabase project**: test migration/RLS, shared deletion attempt limit, fresh-login step-up, recovery isolation, account deletion lifecycle and data retention.
- Deploy an operator-approved **private HTTPS staging build** from its tested Git SHA, verify deployed revision, safely test Groq response boundaries, and get independent Islamic/safeguarding/source, accessibility and privacy reviews.
- Confirm official local facts with Zakaria Masjid before presenting them as current, and do not imply mosque endorsement or public availability of `zakaria.ai`.

**The downloadable HTML is a real interactive offline learning preview, not a connected AI chatbot.** No public deployment, personal-data collection or live service configuration was performed in this release.
