# Zakaria AI continuation report — 25 October 2026

## Changes in this working copy

- Added a fail-closed prayer dashboard panel to the home shell. It displays no prayer times unless a future adapter provides a complete, source-labelled and fresh timetable. The current panel directs visitors to the official Zakaria Masjid website because the official source was unreachable during this session.
- Added pure validation helpers for source-labelled Jama'at times, stale-data rejection, UK `Europe/London` date/time handling, and cautious general weather messages that explicitly avoid claiming courtyard conditions are known.
- Added regression tests for the dashboard validation and fallback rules.
- Hardened timetable synchronization verification with four additional cache-path checks: accepted live data is cached, a network failure may reuse only a validated same-day cache, and previous-day/corrupted cache records are rejected.
- Added `docs/FEATURE-PREVIEW-TIMETABLE-SYNC.md` documenting the endpoint contract, cache limitations, validation rules and release blockers.
- Explicitly rejected the proposed hard-coded “emergency” prayer times because no source evidence verifies that they match Zakaria Masjid.
- Added a local-only “Copy answer” action for assistant responses. It copies the answer and, when available, its source reference/URL to the device clipboard; no export request is sent to the server. Clipboard denial is announced accessibly.
- Added smoke checks for the dashboard and chat-copy action, and included them in `npm run verify:offline`.

## Verification

- Dependency-free verification: **430/430 assertions across 26 suites passed**.
- TypeScript/TSX syntax scan: **83 files passed with zero syntax diagnostics**.
- Heuristic secret scan: passed.
- Live Zakaria source check: **failed closed**; the official homepage and events page could not be retrieved, so no live prayer timetable or current events are confirmed.
- Full TypeScript typecheck/build and Vitest: **not verified** because dependency installation did not complete in this environment. A syntax scan is not a substitute for those checks.
- PostgreSQL migration execution, Supabase deployment, browser testing and real-device testing remain outstanding.

## Important design limits

- No fabricated Jama'at times, weather observations, Ramadan dates, school term dates, volunteer opportunities, Janazah notices or traffic closures are included.
- The dashboard has a fail-closed synchronization controller, but it is not a confirmed live integration: the official endpoint is not configured/verified. The cache is device-local and must not be described as freshly reconfirmed by the mosque.
- The community-alert migration remains unapplied until tested against a disposable PostgreSQL database and approved for the actual Supabase schema.
- Ask-the-Imam intake must not be called anonymous or unlogged until the server-side retention, access control, transport, redaction and audit behaviour have been implemented and independently tested.

## Follow-on work: scholar question preparation

Added `ScholarQuestionPrep.tsx`, mounted below the main app pathways. It creates an editable draft locally, enforces character limits, warns users not to include identifying details, and offers a clipboard-only action. It does not submit, persist, or claim to anonymously route questions. Added a feature preview document and 8 dependency-free smoke assertions.

This is preparation support only, not a live Ask-the-Imam service. A real scholar submission flow remains blocked on an approved recipient, access controls, retention/deletion rules, safeguarding process, and privacy review.

## Follow-on pass: server-side high-stakes scholar escalation

- Added `requiresScholarEscalation` to the shared Edge Function topic-scope module. It catches explicit fatwa requests and personal-case wording paired with selected high-stakes areas (including talaq/divorce, inheritance, mortgage/riba, medication/fasting and related sensitive cases).
- The Edge Function returns a fixed `scholar-escalation` response before invoking Groq. It does not create a submission, store a question or claim to contact a scholar.
- Added 14 assertions covering both intended escalation and educational questions that should remain in scope; registered this suite with the offline verifier.
- Dependency-free verification now passes **452/452 assertions across 28 suites**. Syntax scan: **84 TypeScript/TSX files**, zero syntax diagnostics. Heuristic secret scan passed.
- Attempted `npm ci --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000`; npm exited with an internal `Exit handler never called!` error, so dependencies remain unavailable and full typecheck/Vitest/build are still not certified.
- This guard is a keyword-based safety layer, not a semantic guarantee. It requires scholarly review, test coverage against realistic phrasing, and staging verification before production. No hosted service or database was changed.

## Safeguarding-first patch — 25 October 2026

- Reviewed the actual v7 ZIP and reproduced the reported weakness in the shared topic-scope guard: safety coverage was narrow and the client/server used one generic safety reply.
- Added `getSafetyResponse()` with deterministic category-specific replies for suicidal/self-harm disclosures, domestic abuse, forced marriage, grooming/child exploitation, radicalisation concerns and urgent medical emergencies.
- Safety classification now runs before the Islamic-only scope refusal; the Edge Function returns the fixed reply before the scholar escalation check, model provider call, or live-source retrieval. The browser uses the same shared response helper for an immediate local response.
- Added English indirect phrasing, common Roman Urdu wording, and selected Urdu-script signals. This is still a first-layer keyword detector and cannot guarantee detection of every phrasing.
- Checked support contact details against official UK sources and documented them in `docs/SAFEGUARDING-RESPONSE.md`. No unconfirmed Zakaria safeguarding lead or reporting inbox is claimed; the feature does not submit, forward or store safeguarding reports.
- Improved scholar-case patterns for `talaq`/`talaaq`, `wirasat`, `sood`, and personal loan-with-interest wording; removed the overly broad standalone `me`/`my family` signal to reduce false positives. Added regression checks for general educational questions.
- Verification: dependency-free suite **523/523** across 29 suites; syntax scan **84 TypeScript/TSX files, zero syntax diagnostics**; heuristic secret scan passed; ZIP integrity checked.
- Not verified: full `npm ci`, semantic typecheck, Vitest, production build, browser flow, staging Supabase, live endpoint, or scholarly/masjid approval. Release remains blocked on these checks and a formal safeguarding review.


## Safeguarding regression pass — v9 working copy — 25 October 2026

- Added explicit regression coverage for indirect suicidal distress, uncle touching and secrecy, an online adult requesting photos from a 13-year-old, parental physical abuse, coercive control, threats tied to marriage, Roman Urdu spelling variants, a forced-marriage disclosure embedded in a religious question, and ISIS recruitment content.
- Added limited follow-up safeguarding mode: explicit short follow-up questions can reuse the category-specific response when recent user history contains a safeguarding disclosure. This is a deterministic heuristic, not an ongoing case-management system.
- Distinguished neutral educational questions about suicide and forced marriage from personal crisis disclosures; added `wirasat`/inheritance and pregnancy-related language to Islamic topic scope.
- Updated ACT Early response with daily 9am–5pm staffed hours and out-of-hours transfer information, checked against public-sector guidance. Reconfirmed Forced Marriage Unit out-of-hours number 020 7008 5000 on GOV.UK; rechecked Samaritans, domestic abuse and child-protection numbers against official sources.
- Clarified that safeguarding replies do not automatically alert anyone, while chat history may remain visible and saved-chat features may retain content.
- Verification: `node scripts/verify-offline.mjs` passed **555/555 assertions across 29 suites**; `node scripts/syntax-scan.mjs` passed **84 TypeScript/TSX files with zero syntax diagnostics**; heuristic secret scan passed.
- `npm ci --ignore-scripts --no-audit --no-fund` timed out in this environment. Full typecheck, Vitest, production build, browser tests and staging Supabase remain unverified. This ZIP is not approved for public launch; a named safeguarding lead and masjid review are still required.

## Dependency-install retry — 25 October 2026

- Retried a clean dependency install with `npm ci --no-audit --no-fund`; it timed out. The latest npm log records `EAI_AGAIN` registry failures, and this runtime has no `node_modules` directory or usable local tarball cache.
- The 555/555 dependency-free checks, 84-file syntax scan, and heuristic secret scan pass, but these do not establish full app correctness.
- Added `docs/RELEASE-GATE-STATUS-2026-10-25.md` with exact next commands and the explicit release gate. Do not regenerate the lockfile or claim a passing build as a workaround for registry access.

## Safeguarding regression update — 25 October 2026
- Addressed the three remaining test gaps: brother's threat tied to marriage, touching disclosures involving teachers/imams/tutors, and a kind acknowledgement after a recent safeguarding disclosure.
- Removed the forced-marriage response's claim that GOV.UK lists a hard-coded out-of-hours number. Current GOV.UK and a separate government guidance document differ; the bot now directs users to the live official page and says to call 999 in immediate danger.
- `node --experimental-strip-types scripts/verify-offline.mjs`: **584/584 assertions across 29 suites passed**.
- `node scripts/syntax-scan.mjs`: **84 files, zero syntax diagnostics**. Secret hygiene heuristic passed.
- Global TypeScript attempt is blocked by missing installed type definitions (`react`, `react-dom`, `chai`, etc.). Full install/typecheck/Vitest/build remain unverified until a network-enabled environment is available.
- Next feature ideas are queued behind release gates, in this order: visitor guide, talk-to-a-person page using only verified official contact details, then trustee-controlled kill switch/status banner. Do not invent parking, wudu, women's-section, accessibility, office-hour or Friday-timing details; require committee approval first.

## Follow-up release-gate attempt

- Re-ran typecheck and build; both stop on missing type definitions in the incomplete `node_modules` tree.
- `npm test` cannot start because Vitest is missing.
- `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=15000` timed out again.
- Offline regression checks remain green: 584/584 assertions across 29 suites; syntax scan 84 files / zero diagnostics; heuristic secret scan passed.
- New source archive: `Zakaria-AI-Bolt-v12-verified-source.zip` (217 entries; ZIP integrity passed). Full production verification remains outstanding.

## Safeguarding regression expansion — v14 working update — 25 October 2026

- Expanded `scripts/smoke-safeguarding.mjs` from 36 to **72 named scenarios**, with **250 assertions**. New families cover tutor/madrasah teacher/relative/coach/babysitter behaviours, being made to sit on an adult's lap or touch an adult, unwanted pictures plus secrecy, explicit death threats if someone leaves, threats around refusing marriage, fear of going home, and common closings after disclosure (`jazakallah khair`, `salaam`, `amin`, and Urdu-script forms).
- Extended deterministic patterns in `supabase/functions/_shared/topic-scope.ts` and added a dedicated `unsafe` response for first-person statements about being scared to go home or having nowhere safe to go. The response offers 999 for immediate danger, a safe staffed public place, Childline for children/young people, and 101 for non-emergency police help.
- Acknowledgement regression checks confirm a kind response only when recent history contains a safeguarding disclosure; a standalone religious closing does not trigger the safety flow, and an unrelated later user message ends the acknowledgement context.
- Updated `docs/SAFEGUARDING-RESPONSE.md` and the verifier's expected safeguard assertion count. This remains a pattern matcher, not a semantic classifier; the expanded set identifies known examples but does not estimate real-world detection accuracy.
- Verification: `node --experimental-strip-types scripts/verify-offline.mjs` **702/702 assertions across 29 suites — PASS**; `node scripts/syntax-scan.mjs` **84 TypeScript/TSX files with zero syntax diagnostics — PASS**; `node scripts/scan-handoff-secrets.mjs` **PASS (heuristic only)**.
- Full gates remain blocked by incomplete local dependencies: `npm run typecheck` fails on missing type-definition packages; `npm test` reports `vitest: not found`; `npm run build` fails at the same missing definitions. `node_modules/.bin/tsc` and `node_modules/.bin/vitest` are absent. No semantic typecheck, Vitest run, production build, browser/staging test, or live service test is claimed.


## Continuation after v14 independent user test — safeguarding v15 work

### Changes made
- Added a general-support fallback that combines personal/family pronouns with a risk cue so likely first-person disclosures are not refused merely because an exact phrase is missing. It remains a conservative lexical gate, not semantic understanding.
- Added regression cases for the 19 v14 misses: five self-harm/suicide prompts, three child-safeguarding prompts, two forced-marriage/abduction prompts, six family/partner abuse prompts including Roman Urdu, photo blackmail, stalking by an ex, and nowhere to sleep tonight.
- Added National Domestic Abuse Helpline 0808 2000 247 to the unsafe-home response.
- Added homelessness-specific next steps to the unsafe/no-shelter response: the official GOV.UK council route and Shelter England 0808 800 4444 (weekdays 8am–5pm, advice only).
- Expanded Islamic topic terms to include khutbah/khutba and prophets' names; exact topic regression prompts now pass.
- Added `safeguarding-secondary-check.ts`, a fixed-category classifier for narrowly matched ambiguous disclosures. It sends no history; the client omits both history and age category for candidate calls. Model output cannot be shown directly. The classifier flag defaults off; disabled, unavailable, malformed, or unflagged responses fall back to fixed general support.
- Added `docs/SAFEGUARDING-INDEPENDENT-REVIEW.md` and `scripts/run-private-safeguarding-review.mjs`. The masjid safeguarding lead can keep at least 30 holdout messages in `.private-safeguarding/cases.json` (git-ignored), with the runner suppressing prompt content.

### Local results at this point
- Safeguarding: 327/327; 91 cases.
- Islamic topic scope: 42/42.
- Privacy notice smoke: 10/10.
- Model classifier behavior is mocked in unit-style smoke checks only; no live Groq, deployed Edge Function, legal/privacy approval or human safeguarding review has been verified.

## Safeguarding fallback and response-envelope fix — v15 follow-up — 25 October 2026

- Tightened the broad personal-context + risk-cue fallback so only exact neutral educational questions are exempt. An educational lead-in no longer suppresses an appended personal disclosure; a dedicated regression now covers that combination.
- Confirmed every one of the 19 novel v14 misses supplied during review is now represented in the regression set. Safeguarding suite: **331/331 assertions across 91 scenarios**.
- Fixed a transport-level issue found during code inspection: the Edge Function's `safeguarding-review` and `scholar-escalation` modes were not accepted by the browser response validator. The browser now accepts both and displays their fixed server-authored response as a non-live/demo response. Added Vitest unit cases and expanded the dependency-free provider-envelope check. This bug fix was inferred from source inspection; Vitest could not run here because dependencies are incomplete.
- `node scripts/verify-offline.mjs`: **787/787 assertions across 29 suites — PASS**.
- `node scripts/syntax-scan.mjs`: **85 TypeScript/TSX files with zero syntax diagnostics — PASS**. `node scripts/scan-handoff-secrets.mjs`: **PASS (heuristic only)**.
- Retried `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=12000` under a 30-second limit. It timed out; the newest npm debug log again reports `EAI_AGAIN` while retrieving packages from `registry.npmjs.org`. `node_modules` is partial, and `tsc`, `vitest`, and `vite` executable links are missing.
- Not verified: semantic typecheck, Vitest, production build, browser tests, actual Groq classifier behavior, deployed Supabase Edge Function, DB/staging checks, privacy approval, or safeguarding-lead approval. The classifier remains opt-in and defaults off; the builder-authored regression suite is not an independent safety measure.

## Product development round — v16 — 25 October 2026

### User-facing features added
- Added three session-level Deen answer modes: **Clear answer**, **Study together**, and **Prepare for a scholar**. The UI uses accessible pressed-state buttons and responsive cards. The mode is passed through the typed client request and validated against a fixed enum in the Edge Function.
- Server-side mode instructions shape presentation only. Study mode defines Arabic terms in plain English and ends with a recap/reflection; scholar-prep mode helps organise a neutral question but cannot issue a personal fatwa or claim to contact a scholar; clear mode leads with a direct answer and uncertainty statement.
- The selected mode is deliberately omitted for ambiguous safeguarding classifier requests. The existing safety and scholar escalation gates execute before the mode context is built.
- Added a six-topic first-visit guide for first visits, prayer/wudu, women and families, accessibility, Friday visits, and parking. All building-specific facts are explicitly marked unverified and the guide asks users to confirm them through official channels.
- Corrected About copy so it no longer asserts that no live AI or external service is connected; it now accurately explains that live configuration depends on the deployment and demo responses are labelled.
- Added `docs/DEEN-LEARNING-MODES.md` and `docs/PRODUCT-DIFFERENTIATORS.md`, plus new source-level smoke tests for the two features.

### Verification
- `node scripts/verify-offline.mjs`: **810/810 assertions across 31 suites — PASS**.
- New Deen answer-mode checks: **13/13**.
- New visitor-guide checks: **10/10**.
- `node scripts/syntax-scan.mjs`: **87 TypeScript/TSX files transpiled with zero syntax diagnostics — PASS**. This is not semantic typechecking.
- `node scripts/scan-handoff-secrets.mjs`: **PASS (heuristic only)**.
- Fresh `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=10000` retry timed out; latest npm log again records `EAI_AGAIN` for `registry.npmjs.org` package downloads. `node_modules` is partial and excluded from the release archive.
- Full semantic typecheck, Vitest, production build, browser interaction, deployed Edge Function and Supabase staging tests remain **NOT VERIFIED**. The answer-mode and visitor-guide smoke tests are source-level tests, not a substitute for running the UI.

### Product direction
- The intended differentiator is a purpose-built Islamic learning companion with source transparency, scholar-prep support, verified local navigation and stronger Deen context—not an unsupported claim of being universally more intelligent than ChatGPT.
- Next safe feature candidates remain the committee-approved human-contact directory and trustee-controlled status/kill switch, but full dependency-based gates and independent safeguarding review remain release blockers.
