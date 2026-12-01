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
| Community | `updates`; lazy-loaded `CommunityHub`, `CommunityAlerts`, contact/enquiry/network components | Dedicated route/heading contract in `smoke-built-browser.mjs`. Community notice smoke tests check required source provenance, HTTPS-only source links, recorded source label/time and failure behaviour. The contact card's two addresses and phone numbers were rechecked against the official contact page on 1 December 2026; the card displays that check date and links back to the source. | **SOURCE PRESENT; provenance gate implemented.** This check verifies only the published contact details on the official page, not current prayer times, notices, timetable, school status, opening hours, facilities or local arrangements. Live feed requires a configured service and real moderation; it is not an emergency service. |
| Start Here | `start-here`; `StartHere`, `GuidedStart`, recommendation helper and ShareDemo | Dedicated route/heading contract in `smoke-built-browser.mjs`; full navigation smoke checks route registry and links. Source inspection confirms role/goal choices are temporary UI state, suggestions open existing routes, and page copy says the product is independent and not an official mosque channel. | **SOURCE PRESENT; route contract exists.** Need test all role/goal combinations in browser, keyboard operation, share-link privacy and mobile layout. Recommendations are navigation aids, not personalised religious advice. |

## Cross-page findings

1. **Seven destinations are distinct React routes.** The canonical route IDs are `daily-deen`, `journey`, `chat`, `explore`, `how-it-works`, `updates` and `start-here`. The App renders a dedicated panel and page masthead for each.
2. **Navigation is centralised.** `full-tabs.ts` is the canonical registry; hash routes support deep links and Back/Forward restoration. The header exposes primary links and a More menu; mobile navigation includes the main-page directory.
3. **Page-level content is not uniformly the same kind of feature.** Daily Reflection, Journey and Chat have interactive stateful components; Explore is a navigation/library surface; How It Works is explanatory; Community combines local-information components and official links; Start Here is a guided router.
4. **Privacy claims need to stay precise.** Journey and reflection are session-only. Notebook and chat have separate storage/consent controls. A manually downloaded reflection is an unencrypted file.
5. **Religious trust remains a release gate.** This audit does not validate Qur’an/Hadith content, translations, tafsir, hadith grading, fiqh rulings, scholar approval or institutional endorsement.
6. **Local information remains a release gate.** The official contact page was opened and the displayed mosque/education-centre addresses and phone numbers were checked on 1 December 2026. This is a point-in-time source check, not a live data feed or guarantee that details cannot change. No live prayer times, mosque events, admissions, availability or announcements were verified. A source URL or timestamp alone does not prove a claim is true or official.
7. **Exact-head CI and browser evidence passed on 2026-12-01.** For current PR head `63d65b3bd4adfeee868f2e5da321cd2bf5364351`, full application CI run `46674951167` passed, including offline/mocked verification, Vitest, TypeScript, Vite production build, real React Chromium smoke, guest-only desktop/mobile screenshot capture, static PWA/offline browser checks and disposable PostgreSQL/RLS checks. React build-proof run `46674951573` passed on Node 22 and Node 24, including real compiled-page Chromium checks. Human screenshot review covered Home, Start Here and Community on desktop/mobile. These results are not live-service certification or full accessibility acceptance.

## Acceptance still outstanding

- Human screenshot review has now covered Home, Start Here and Community at desktop/mobile sizes. Still inspect the other four primary pages and exercise all seven pages on a real narrow viewport; CI screenshot capture is not a substitute for full interaction review.
- Manually inspect all seven pages at desktop and narrow mobile widths; exercise every primary action, keyboard focus, Back/Forward, loading/error and empty states.
- Conduct screen-reader checks and confirm focus movement after route changes.
- Review Daily Reflection's source records and paraphrases with qualified editorial reviewers before public religious-content claims.
- Verify any Community data against authorised, current official sources; do not populate assumed schedules or notices.
- Test Chat with a free, hard-capped staging configuration only if one is already available and explicitly approved. No paid calls or billing setup.
- Keep PR #42 draft. No merge, production deployment, Netlify/Supabase/provider changes, public launch or community outreach is authorised by this audit.

**Conclusion:** all seven primary pages are present in the recovered React source and have route-level automated contracts. The current exact candidate commit has passed full automated application CI and the separate Node 22/24 React build-proof workflow, including real Chromium checks. The product is **not yet certified launch-ready**: live integrations, religious/editorial review, human visual inspection, real-user accessibility/usability and authorised local-information verification remain open.

## Latest accessibility and CI update (2026-12-01)

The Guided Start disclosure received a targeted accessibility improvement on the current PR #42 head:
- Its `aria-controls="zd-guide-controls"` target now remains mounted while collapsed and is hidden with the native `hidden` attribute.
- The disclosure exposes its expanded/collapsed state through `aria-expanded`.
- Role and goal selectors have explicit associated labels.
- The recommendation heading uses a polite, atomic live region so updated suggestions can be announced.
- Navigation actions are explicit non-submit buttons.

The new `scripts/smoke-guided-start-accessibility.mjs` adds six static source assertions for those properties. It is included in the offline verification suite. This is a source-level regression check, not a screen-reader test.

For exact PR #42 head `857914c8acbf9d4ac2510f7edebb3780a8a8ec61`, full CI run `46681230435` completed successfully:
- Application tests/build: offline and mocked safety suite, 100 privacy/accessibility/release contracts, Vitest, TypeScript, production build, real React Chromium smoke and guest desktop/mobile screenshot capture.
- Static PWA: loopback HTTP checks, Chromium service-worker installation/offline reload and privacy/keyboard interactions.
- Database: migrations and RLS smoke tests against disposable PostgreSQL.

The manual static Netlify preview, live staging preflight and technical staging evidence jobs were skipped. No deployment occurred. These results do not certify live Supabase, live AI provider behaviour, real user journeys, screen-reader compatibility, religious/editorial accuracy or launch readiness.

## Chat accessibility and complete visual capture update (2026-12-01)

Chat accessibility changes on PR #42:
- The current conversation is now exposed as a named region.
- Answer feedback controls use a named group; the answer-review panel uses a named region.
- The per-keystroke character counter is no longer a polite live region, avoiding repeated announcements while typing.
- The conversation history retains its polite live-log semantics, and the composer retains its programmatic label.
- `scripts/smoke-chat-accessibility.mjs` adds seven static source assertions and is included in the offline verification suite. These assertions do not replace screen-reader testing.

For exact PR #42 head `8311802fe2cbced0a159e9d81c63656464e045cd`, full CI run `46683729980` completed successfully:
- Application: offline/mocked suite, 500 synthetic privacy scenarios, 100 privacy/accessibility/release contracts, Vitest, TypeScript, production build, compiled-file audit, real React Chromium smoke, guest desktop/mobile screenshot capture, standalone preview Chromium interactions, dependency advisory audit and artifact retention.
- Static PWA: loopback HTTP, Chromium service-worker installation/offline reload, keyboard/privacy interactions and reviewed static PWA artifact.
- Database: migrations and RLS smoke tests against disposable PostgreSQL.
- Manual static Netlify preview remained skipped; no deployment was performed.

The guest-only visual QA artifact `zakaria-v163-guest-visual-qa` was inspected manually after the run. Captures cover all seven primary pages at desktop and mobile widths (16 images total). The visual system is consistent, text hierarchy is clear, and the sampled mobile layouts stack without obvious horizontal overflow. The Chat and Daily Reflection mobile captures were inspected at full resolution; the chat composer and prompt chips remain readable, and reflection cards are legible. This is a visual screenshot review, not full interaction, responsive-device, screen-reader or religious-content acceptance.

The visual review does not close the editorial gate: the Daily Reflection content still needs qualified review of exact references, paraphrase accuracy, translations/context and age suitability. Live AI, Supabase, mosque notices/timetable, authentication and current local information remain unverified.

**Current status:** the exact PR #42 head has a green full CI run and all-seven-page desktop/mobile visual captures reviewed. Keep PR #42 draft and unmerged. No production deployment, paid service, billing change or outreach is authorised.

## Route-focus accessibility and exact-head CI update (2026-12-01)

The candidate adds `scripts/smoke-route-focus-accessibility.mjs`, registered in the dependency-free offline suite with nine source-level assertions. It checks that:
- Initial page load does not steal focus.
- Explicit in-app navigation arms focus only when changing destination.
- The main landmark receives focus after the destination route renders.
- Browser Back/Forward navigation arms destination focus.
- Navigation event listeners are cleaned up.
- The main landmark is programmatically focusable.
- The skip link focuses the main landmark without replacing the route hash.
- Escape closes the mobile page directory and returns focus to its trigger.
- Changing routes closes the mobile directory.

These are source-contract checks only. They do **not** demonstrate keyboard-only usability in a live browser, screen-reader announcement quality, focus visibility on every route, or correct focus behaviour across all browser/device combinations. The built React browser smoke still verifies route mounting and selected navigation state, not full keyboard interaction.

For exact PR #42 head `b3e06da59bc44ab87b2fadf15dbaea8dd5e52549`:
- Main CI run [46685403314](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46685403314) completed successfully. Application tests/build, static PWA browser/export and disposable PostgreSQL/RLS jobs passed.
- React dependency/build proof [46685403352](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46685403352) completed successfully.
- Manual static Netlify preview, live staging preflight and technical staging evidence jobs were skipped intentionally. No deployment occurred.

**Next accessibility evidence required:** exercise all seven pages with keyboard-only navigation in a real browser, check focus visibility and destination focus after both in-app navigation and Back/Forward, then conduct screen-reader checks. Do not describe the source assertions as completed accessibility testing.

The candidate remains draft and unmerged. Live AI/Supabase integrations, authorised current community data, qualified religious/editorial review, and launch approval remain outstanding.

## Compact chat first-use prompts and real-browser interaction (2026-12-01)

The Chat page now presents four starter prompts initially: a basic Islamic-learning question, a Qur'an reference lookup, a Tabligh question and a respectful da'wah question. Eight additional prompts remain available in a collapsed native disclosure. This reduces the initial mobile scroll without removing the existing community, school and service prompts.

- The starter prompt order was changed to represent the app's wider Islamic-learning and community purpose rather than leading with several local institution questions.
- The disclosure uses native `details/summary`, remains collapsed on first load, and has a visible keyboard-focus outline and a 44px minimum summary target.
- `scripts/smoke-chat-prompt-disclosure.mjs` adds eight source-level assertions and is registered in the dependency-free offline suite.
- `scripts/smoke-chat-prompt-disclosure-browser.mjs` exercises the actual compiled React Chat route in headless Chromium. It verifies four top-level prompts, eight nested prompts, initial collapsed state, open/close behaviour, and that no chat message is submitted. It does not contact an AI provider.
- The guest-only screenshot artifact for the exact candidate head was inspected after capture. The mobile Chat page shows the four starter prompts and the collapsed “Show 8 more example questions” disclosure; the composer, privacy status and answer-style settings remain visible without scrolling through all twelve examples. This is screenshot review, not full device or accessibility acceptance.

For exact PR #42 head `81fc2960588130886c7e8b120f90e98aba2cb784`:
- Full CI run [46690371718](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46690371718) completed successfully. Offline/mocked safety verification, Vitest, TypeScript, production build, compiled React Chromium smoke, the new real Chromium chat-disclosure interaction, guest desktop/mobile screenshot capture, static PWA browser/offline checks, standalone preview Chromium checks, npm advisory audit, artifact retention and disposable PostgreSQL/RLS tests passed.
- React dependency/build proof [46690371812](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46690371812) completed successfully on Node 22 and Node 24, including real compiled-page Chromium checks.
- Manual static Netlify preview, live staging preflight and technical staging evidence remained skipped. No deployment occurred.

**Limits:** the new interaction check proves only the native disclosure's behaviour in the compiled browser build. It does not certify full keyboard-only usability, screen-reader quality, real mobile-device behaviour, AI responses, Supabase, mosque data, or religious/editorial accuracy. Keep PR #42 draft and unmerged; no production deployment, paid service, billing change, public launch or community outreach is authorised.

## Real-browser navigation and focus verification (2026-12-01)

A second compiled-app browser harness now exercises actual navigation interactions at mobile (390×844) and desktop (1365×900) sizes. It does not use mocks for the React page, and it does not contact a backend.

- Mobile: opens the Pages directory, sends Escape, verifies it closes and focus returns to the persistent menu trigger, reopens it, selects Explore, verifies the directory closes and the destination main landmark receives focus, then activates the skip link and confirms focus remains on main without changing the route hash.
- Desktop: opens More, sends Escape, verifies the disclosure closes and focus returns to its summary, reopens it, selects How It Works, verifies the disclosure closes and the destination main landmark receives focus, then activates the skip link and confirms the route hash is unchanged.
- The browser output recorded every assertion as true for both viewports. This is real Chromium interaction evidence for those paths, not full screen-reader, browser/device matrix or user testing.

For exact PR #42 head `c19f298dcdba6fe2a34be12385c9507ecd6557a2`:
- Full CI run [46691367144](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46691367144) completed successfully. In addition to the previous suites, the real compiled React chat-prompt disclosure and mobile/desktop navigation-focus browser interactions passed.
- React dependency/build proof [46691366889](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46691366889) completed successfully on Node 22 and Node 24.
- The 16-image guest-only desktop/mobile visual capture completed successfully. No production deployment or live staging check was performed; the opt-in deployment and staging jobs remained skipped.

**Remaining:** perform human keyboard and screen-reader checks on a supported real device/browser combination, obtain qualified religious/editorial review, verify authorised current community information, and test approved live services only within zero-spend constraints. These automated browser paths do not certify launch readiness.

## Complete 24-destination real Chromium acceptance (2026-12-01)

A dedicated browser acceptance script, `scripts/smoke-all-destinations-browser.mjs`, now drives the real compiled React application through every canonical destination using the mobile Pages directory. It imports the actual `ALL_TABS` registry and independently asserts the exact expected 24 destination IDs before launching Chromium.

For each destination the test:
- Opens the actual mobile Pages menu and expands the native “All tools and resources” disclosure.
- Finds and clicks the real navigation link for the destination.
- Confirms the hash route and document title match the canonical ID and label.
- Confirms the corresponding `tab-panel-<id>` region is visible and contains a non-empty page heading.
- Confirms the matching mobile navigation link reports `aria-current="page"`.
- Rejects the page-level loading fallback and the page error boundary.
- Confirms the mobile navigation menu has closed after route selection.

The browser is guest-only. Outbound hostname resolution is blocked while localhost/127.0.0.1 remains available for the compiled application. No sign-in, provider request, live Supabase integration or community data call is part of this acceptance pass.

For exact PR #42 head `e50014f7ed36ad553c3101d33a4001d43670e5a6`:
- Full CI run [46738915696](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46738915696) completed successfully. The 24-destination browser acceptance, seven-primary-page Chromium smoke, chat prompt disclosure interaction, mobile and desktop navigation-focus interactions, guest screenshot capture, dependency audit, PWA/offline checks, Vitest, TypeScript, production build and disposable PostgreSQL/RLS checks all passed.
- React dependency/build proof [46738915744](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46738915744) completed successfully on Node 22 and Node 24, including real compiled-page Chromium checks.
- The visual QA artifact `zakaria-v163-guest-visual-qa` captured all seven primary pages at desktop and mobile sizes (16 screenshots). The latest mobile Chat and Explore screens were visually inspected. The Chat page retains four first-use prompts with eight secondary prompts collapsed.
- Manual static Netlify preview, live staging preflight and technical staging evidence were skipped. No public deployment or production configuration change occurred.

**Acceptance result:** 24/24 canonical destinations mounted through real mobile navigation with the route, title, heading, active-link and menu-closure assertions passing. This closes the destination-mount/navigation gap in the automated guest-mode browser suite. It does not certify sign-in/account workflows, live AI or Supabase behaviour, current mosque data, source accuracy, screen-reader quality, real-device usability, scholar approval or launch readiness.

**Current approval boundary:** PR #42 remains draft and unmerged. No production deployment, paid service, billing change, public launch or community outreach is authorised.


## Full route-history acceptance and Node-matrix exception (2026-12-01)

For PR #42 head `6a4d62cb6bac2cbb550332646509b415c923c515`:
- Full application CI run [46740407328](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46740407328) completed successfully. This includes the 24-destination Chromium acceptance script. That script fails unless all 24 navigation selections and all 48 browser Back/Forward restorations succeed; each history restoration checks the expected hash, title, visible page/heading, closed mobile menu and focus on the main landmark.
- The separate React build-proof workflow [46740407332](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/46740407332) passed on Node 24. Its Node 22 job passed exact locked dependency installation, 628 Vitest tests, TypeScript typecheck, Vite production build and compiled-output audit, but its separate compiled-page Chromium smoke timed out on Home with zero HTML bytes. The job correctly records Node 22 browser evidence as **NOT VERIFIED**; it is not a green Node 22 proof. The main application CI's real Chromium route suite did pass.
- The timeout did not establish an application rendering defect: the failed Node 22 smoke received no document HTML before exit 124, and the Node 24 real-browser job passed. Treat this as an unresolved Node 22 browser-runner/harness failure until rerun evidence exists; do not silently waive it.
- Manual static Netlify preview, live staging preflight and technical staging evidence were skipped. No deployment occurred.

A follow-up commit `a73d9cbc5a0c0b882440cc2ab417bd7c746b30cb` adds an explicit success line to the 24-route browser harness so future CI logs visibly report the 48/48 history result, rather than relying only on the harness's pass condition. That logging-only change still requires fresh exact-head CI before it is treated as verified.

**Current approval boundary:** PR #42 remains open, draft and unmerged. No production deployment, paid service, billing change, public launch or community outreach is authorised. Religious/editorial review, live services, authorised current community information, real-device accessibility and user acceptance remain release gates.
