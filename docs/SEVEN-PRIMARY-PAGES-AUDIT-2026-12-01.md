# Seven primary pages — source and acceptance audit (2026-12-01)

**Candidate:** `recovery/product-baseline-audit-20261130` (PR #42, draft, unmerged)
**Product baseline:** original seven-page React application recovered from PR #20, not the reduced PR #41 chain.
**Audit method:** source inspection plus the repository's automated acceptance contracts. This is not a user study, a live-service test, or a claim of religious/editorial approval.

## Status definitions

- **SOURCE PRESENT** — the page has a dedicated route and component in the React application.
- **AUTOMATED CONTRACT** — a named local/CI test checks a stated property. Static source assertions are not equivalent to a full interaction test.
- **LIMITED / NOT VERIFIED** — a live dependency, external fact, real-user interaction, mobile behaviour, or other proof is still outstanding.

## Page-by-page results

| Primary page | Route / implementation | Evidence available | Status and remaining work |
|---|---|---|---|
| Daily Reflection | `daily-deen`; `DailyDeen`, `PrivateReflectionWorkspace`, App-owned `ReflectionDraft` | `smoke-built-browser.mjs` includes a dedicated route/heading contract. `smoke-v149-simpler-website.mjs` checks the seven-page shell and home navigation. Source inspection confirms Qur’an/Hadith references link outward, English text is labelled paraphrase, reflection draft is in App memory, and copy/download are explicit user actions. | **SOURCE PRESENT; route contract exists.** The content collection's scholarly/editorial review, source-by-source accuracy, age suitability and actual browser interaction still need review. Downloaded text is unencrypted. |
| Your Journey | `journey`; `JourneyDashboard`, `WeeklyStudyPlanner`; parent-owned session state | Dedicated route/heading contract in `smoke-built-browser.mjs`. Source inspection confirms six optional steps, weekly planner, reset, navigation and explicit no-faith-score copy. State remains in App memory and resets on refresh/close. | **SOURCE PRESENT; route contract exists.** Need real keyboard/touch interaction, screen-reader and small-screen review. Progress is intentionally not durable. |
| Ask Zakaria AI | `chat`; lazy-loaded `ChatSection`, App-owned `useZakariaChat` | Dedicated route/heading contract; `smoke-v151-chat-and-review.mjs` checks composer ordering, default-off history, stop/cancel behaviour, privacy preflight, answer modes and review/save controls. Topic-scope tests check allowed/blocked examples and suggested-prompt consistency. | **SOURCE PRESENT; strong automated coverage.** No live provider call was made; no answer quality, latency, live Supabase session, real moderation, citation accuracy or cost behaviour is certified by these tests. |
| Explore | `explore`; `ExploreHighlights`, `FeatureDirectory`, `Pathways` and optional original-vision disclosure | `smoke-v169-explore-pathways.mjs` checks original collections, student and Da’wah/Tabligh collections, valid destination IDs, route registry and button semantics. `smoke-v100-full-tabs.mjs` checks all registered tabs and route metadata. | **SOURCE PRESENT; navigation contracts exist.** A stale “Four easy routes” description was corrected to “six guided collections”; the v169 smoke suite now asserts that wording. The full directory and original-vision catalogue are intentionally secondary disclosures; verify visual hierarchy in a real browser/device. |
| How It Works | `how-it-works`; `HowItWorks` and `SourceConfidenceGuide` | Dedicated route/heading contract in `smoke-built-browser.mjs`; source inspection confirms five stated safeguards, referral to qualified people and an explicit statement that deployment and independent review are outstanding. | **SOURCE PRESENT; transparency copy exists.** The page describes intended safeguards; it does not prove every safeguard is flawless. Need verify the copy against actual server/client behaviour after future scope changes. |
| Community | `updates`; lazy-loaded `CommunityHub`, `CommunityAlerts`, contact/enquiry/network components | Dedicated route/heading contract in `smoke-built-browser.mjs`. Community notice smoke tests check required source provenance, HTTPS-only source links, recorded source label/time and failure behaviour. Source inspection confirms explicit independent-project disclaimer and direct link to the official mosque website. | **SOURCE PRESENT; provenance gate implemented.** No current mosque notices, timetable, contacts, school status or local arrangements were independently verified in this audit. Live feed requires a configured service and real moderation; it is not an emergency service. |
| Start Here | `start-here`; `StartHere`, `GuidedStart`, recommendation helper and ShareDemo | Dedicated route/heading contract in `smoke-built-browser.mjs`; full navigation smoke checks route registry and links. Source inspection confirms role/goal choices are temporary UI state, suggestions open existing routes, and page copy says the product is independent and not an official mosque channel. | **SOURCE PRESENT; route contract exists.** Need test all role/goal combinations in browser, keyboard operation, share-link privacy and mobile layout. Recommendations are navigation aids, not personalised religious advice. |

## Cross-page findings

1. **Seven destinations are distinct React routes.** The canonical route IDs are `daily-deen`, `journey`, `chat`, `explore`, `how-it-works`, `updates` and `start-here`. The App renders a dedicated panel and page masthead for each.
2. **Navigation is centralised.** `full-tabs.ts` is the canonical registry; hash routes support deep links and Back/Forward restoration. The header exposes primary links and a More menu; mobile navigation includes the main-page directory.
3. **Page-level content is not uniformly the same kind of feature.** Daily Reflection, Journey and Chat have interactive stateful components; Explore is a navigation/library surface; How It Works is explanatory; Community combines local-information components and official links; Start Here is a guided router.
4. **Privacy claims need to stay precise.** Journey and reflection are session-only. Notebook and chat have separate storage/consent controls. A manually downloaded reflection is an unencrypted file.
5. **Religious trust remains a release gate.** This audit does not validate Qur’an/Hadith content, translations, tafsir, hadith grading, fiqh rulings, scholar approval or institutional endorsement.
6. **Local information remains a release gate.** No live prayer times, mosque events, admissions, availability, contacts or announcements were checked here. A source URL or timestamp alone does not prove a claim is true or official.
7. **Exact-head CI and browser evidence passed on 2026-12-01.** For commit `5e4b01e5558ff07c0d77a54654144c4f55f3cd94`, full application CI run `46673220895` passed, including Vitest/offline verification, TypeScript, Vite production build, real React Chromium smoke, desktop/mobile screenshot capture, static PWA/offline browser checks and disposable PostgreSQL/RLS checks. React build-proof run `46673220904` passed on Node 22 and Node 24, including real compiled-page Chromium checks. These are automated checks on the exact candidate commit, not manual accessibility review or live-service certification.

## Acceptance still outstanding

- Manually inspect the retained desktop/mobile screenshots and exercise all seven pages on a real narrow viewport; CI screenshot capture is not a substitute for human visual review.
- Manually inspect all seven pages at desktop and narrow mobile widths; exercise every primary action, keyboard focus, Back/Forward, loading/error and empty states.
- Conduct screen-reader checks and confirm focus movement after route changes.
- Review Daily Reflection's source records and paraphrases with qualified editorial reviewers before public religious-content claims.
- Verify any Community data against authorised, current official sources; do not populate assumed schedules or notices.
- Test Chat with a free, hard-capped staging configuration only if one is already available and explicitly approved. No paid calls or billing setup.
- Keep PR #42 draft. No merge, production deployment, Netlify/Supabase/provider changes, public launch or community outreach is authorised by this audit.

**Conclusion:** all seven primary pages are present in the recovered React source and have route-level automated contracts. The current exact candidate commit has passed full automated application CI and the separate Node 22/24 React build-proof workflow, including real Chromium checks. The product is **not yet certified launch-ready**: live integrations, religious/editorial review, human visual inspection, real-user accessibility/usability and authorised local-information verification remain open.
