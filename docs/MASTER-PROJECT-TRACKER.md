# Zakaria AI Companion — chronological master tracker

This is the single chronological record of the project from the original Replit idea through the Bolt prototype and Cursor-oriented hardening. Earliest Replit prompts and exact timestamps are not all recoverable from the available history, so this is the best available project chronology rather than a claim of complete chat-log reconstruction.

Legend: **DONE** = implemented and locally evidenced; **PARTIAL** = source/scaffold exists but a required external or end-to-end check is missing; **OUTSTANDING** = not implemented/approved.

1. **Original Replit concept — DONE (product direction), PARTIAL (historical detail).** Start a Zakaria community Islamic learning companion; use React/Express/PostgreSQL/Gemini in the original project. The oldest exact prompt history is incomplete.
2. **Move from Replit to Bolt — DONE.** Rebuild in `Zakaria-AI-Bolt-main` when Replit Agent capacity was unavailable. Bolt copy uses React/Vite/Supabase/Groq; the original remains a reference, not the authority for edits.
3. **Initial Bolt interface — DONE.** Green/cream concept, home/explore/about, five learning pathways (Masjid, Islamic Learning, Da'wah & Tabligh, Rida Boys & Rida Girls, Community), responsive chat UI, clearly labelled demo responses.
4. **Audit, isolation and Cursor workflow — PARTIAL.** Project was copied into an isolated working/reviewer structure with source and audit folders kept separate. A Windows Cursor session and every local machine action cannot be observed from this runtime; no claim is made that remote machine verification has happened.
5. **Provider architecture — PARTIAL.** Provider abstraction, Groq Edge Function, server-side secrets, demo fallback, response validation, input/body bounds, timeout/error handling, and database-backed rate-limit source code exist. A real provider-backed chat is not yet verified.
6. **Islamic-only boundary — DONE (source/tests).** Frontend and Edge Function enforce Islam/Deen/Islamic practice plus verified Zakaria community enquiries; unrelated worldly queries have regression coverage.
7. **Qur'an retrieval — PARTIAL.** Explicit numeric reference lookup against alquran.cloud and `en.sahih` translation provenance are implemented. Citation labels are retrieval-only. Live request and complete app integration are not verified in this environment.
8. **Hadith exact-reference retrieval — PARTIAL.** A server-only lookup code path now supports one explicit numbered reference from six listed collections, validates collection/number/English text and source-reported grades, fails closed on ambiguity/unavailability, and carries source metadata through chat/saved-chat validation. Fifteen mocked assertions exercise it. An official API key, live schema/permission test, qualified content review, and any claim of independent authenticity checking remain outstanding; this is not a topic-search engine or fatwa verifier.
9. **Zakaria/Rida knowledge — DONE (source code/provenance checks), PARTIAL (owner approval).** Records include service/contact routes, prayer timetable links, Rida Boys/Girls/Nursery, Madrasah/SEND, Sanatain/adult learning, Education Centre, da'wah/Tabligh learning and service enquiries. Current availability and schedules are not assumed; mosque/staff endorsement has not been obtained.
10. **Live prayer times/events — PARTIAL.** Narrow official-page parsers and mocked integration tests exist; stale/incomplete dates and failures fail closed. Direct Node requests cannot reach the official pages in this environment. Do not label current timings/events confirmed until a real live check passes.
11. **Chat privacy and controls — DONE (source checks).** Clear conversation, bounded message input, in-flight response invalidation, and privacy wording are present. Browser and hosted behaviour still need manual validation.
12. **Accounts and profile — PARTIAL.** Supabase Auth UI/API and private profile migration are drafted. No live/test database migration has been applied or end-to-end tested.
13. **Saved conversations — PARTIAL.** Explicit save/load/delete, record bounds and source URL validation exist. Actual RLS and API operations remain untested against Supabase.
14. **Password recovery and account deletion — PARTIAL.** Source has recovery UI and authenticated server-side deletion requiring typed confirmation; real email, redirects, token handling, RLS and cascade behaviour are unverified.
15. **Source provenance — DONE (local guard).** Current check enforces source reference and review date for 39 shared records, HTTPS, exact approved source hosts and fail-closed handling.
16. **Six Points and Five Masjid A'maals — DONE (local records/tests).** Separate overview and learning records added; the Six Points are not confused with Five Pillars, and Five A'maals/programme targets are not presented as universal fard. Local Zakaria arrangements remain unverified.
17. **eMasjid Live — OUTSTANDING (permission gated).** No recordings were copied, transcribed or ingested. Provider policies require official usage methods and content-producer permission for other use. Obtain written permission covering transcript/model use before proceeding.
18. **Automated checks — DONE for local dependency-free checks; PARTIAL for release checks.** Current suite total is recorded in `VERIFICATION-REPORT.txt`; it includes exact-reference hadith lookup tests, knowledge/provenance checks, twelve saved-conversation database-hardening checks, eleven rate-limit privacy checks, and nine privacy-disclosure checks (309/309 across 17 suites in the latest run). The syntax scan checks TypeScript/TSX syntax, not semantic types. Vitest, full semantic typecheck and production build remain blocked by missing dependencies/network access.
19. **Reviewer handover — PARTIAL.** Editable project and reviewer pack are provided with reviewer instructions and feedback template. Not technically approved. Reviewer must actually inspect, edit if appropriate, and sign off.
20. **Deployment and public launch — OUTSTANDING.** No live service settings, Supabase migrations, secrets or deployment were changed. Launch must wait for dependency install/full test/build, browser and provider integration, trusted-IP/rate-limit validation, security/privacy review, content approval and explicit owner approval.
21. **Verification workflow improvements — DONE.** `npm run verify:offline` runs the registered dependency-free source-safety/mock suites (including the new hadith lookup suite) and asserts each expected count; `npm run scan:secrets` checks common secret patterns and local environment files; `npm run syntax:scan` runs a TypeScript/TSX syntax scan. `VERIFY-ZAKARIA-AI.bat` includes all current offline suites plus the live-source check and then attempts dependency-backed checks.

## Current release decision

**Do not mark the project complete, reviewer-approved, or production-ready yet.** See `OUTSTANDING-BLOCKERS.md` for the actionable gates and why some require external access, credentials, permission or independent review.


### Latest continuation pass — 24 October 2026

- ☑ Hardened the hadith lookup with runtime collection/number/label allowlisting; malformed values are rejected before a network call.
- ☑ Removed stale system-prompt text that contradicted the implemented exact-reference hadith lookup; unsupported/topic-based hadith requests still fail safely.
- ☑ Expanded hadith smoke coverage to 15 checks and updated the consolidated offline verification total to 268/268 across 13 suites.
- ☑ Reduced account profile data collection: removed unused age-band and gender columns from the unapplied migration and updated the account-data documentation. Added a source guard against their accidental reintroduction.
- ☑ Re-ran offline verification (268/268), syntax scan (69 TS/TSX files, zero syntax diagnostics), heuristic hand-off secret scan, and isolated strict typecheck for the changed shared/provider modules.
- ☐ Still outstanding: clean dependency installation, full app typecheck/Vitest/build, direct live-source/API checks, browser tests, non-production Supabase/RLS tests, trusted-edge rate-limit validation, qualified religious/local-information review, required media permissions, independent review and explicit launch approval.


22. **Saved-conversation database hardening — DONE (migration source + local checks), PARTIAL (database execution).** Added `20261024160000_harden_saved_conversations.sql` to enforce JSON array/message count and serialized-size bounds, message role/status/id/content/timestamp structure, allowlisted Qur’an/hadith source URLs and retrieval markers, bounded optional hadith grade metadata, and automatic `updated_at` updates. Added nine source-structure checks and registered them in `npm run verify:offline`. The migration remains unapplied; it must be reviewed and exercised in a dedicated non-production Supabase project.


23. **Rate-limit privacy hardening — DONE (code/source checks), PARTIAL (deployment validation).** The updated Edge Function derives a keyed HMAC identifier from the transient client IP using the server-only service-role key before calling the rate-limit RPC. The new unapplied migration rejects raw identifiers, deletes legacy raw-address counter rows, indexes time-window cleanup and bounds historical counters. Eleven local assertions cover the helper and migration source. Deploy the Edge Function before applying the migration; proxy header trust and SQL behaviour need non-production validation.


### Latest continuation pass — 24 October 2026

- ☑ Added HMAC pseudonymisation so raw client IPs are no longer persisted by the updated rate-limiter code.
- ☑ Added the unapplied rate-limit privacy migration: legacy raw-identifier cleanup, strict HMAC identifier format, indexed time cleanup, and restricted RPC permissions.
- ☑ Added 9 privacy-hardening smoke assertions and registered the new suite in the consolidated offline runner.
- ◐ Attempted `npm ci`; it timed out and `registry.npmjs.org` failed to resolve. Full project tests, semantic typecheck and build remain blocked.
- ☐ Still outstanding: run the complete suite with dependencies, validate migration and header trust in non-production Supabase, perform live official-source and hadith API checks, complete browser/auth/privacy/security/religious review, and obtain explicit launch approval.


24. **User-facing privacy disclosure — DONE (source/local tests), PARTIAL (policy approval).** Added an accessible expandable privacy disclosure in the account panel and updated the chat privacy note. It identifies AI-provider and reference-lookup processing, explicit saved conversations, browser-local session token storage, unverified deletion and rate-limit retention, and warns against sharing sensitive information. Corrected a stale footnote saying password reset was not implemented. Nine source checks pass. The notice is not a substitute for a complete, operator-approved privacy policy.

### Latest continuation pass — 24 October 2026

- ☑ Added keyed HMAC pseudonymisation before storing rate-limit identifiers and an unapplied migration to reject raw identifiers and remove legacy rows.
- ☑ Hardened saved-chat database metadata so Qur’an/hadith source URLs and retrieval markers must match approved paths; missing source URL fields fail closed.
- ☑ Added the user-facing prototype privacy disclosure and corrected outdated password-reset UI wording.
- ☑ Latest offline checks: 306/306 assertions across 17 suites; syntax scan: 70 TS/TSX files, zero syntax diagnostics; heuristic secret scan and isolated strict HMAC helper check passed.
- ☐ Still outstanding: dependency-backed Vitest/full typecheck/production build, direct live-source and live hadith API checks, test Supabase migration execution and trusted-header verification, browser/auth/RLS checks, privacy/legal and scholarly review, mosque approval, required media permissions, independent review and explicit deployment approval.


25. **Rate-limit RPC input validation — DONE (migration source + regression check), PARTIAL (database execution).** Rejects null/malformed HMAC identifiers and invalid window starts (null, negative, non-minute-aligned or implausibly future). Eleven source-level assertions cover the rate-limit privacy helper/migration. Execute against PostgreSQL before release.

25. **Automated Automated CI and disposable PostgreSQL migration harness — DONE (workflow/harness source and local checks), PARTIAL (database job not executed here).** Added GitHub Actions jobs for locked npm install, Vitest, typecheck, production build, offline checks, and PostgreSQL 16 migration/RLS tests. The SQL smoke test exercises cross-user RLS isolation, malformed saved-message/source rejection, age-category constraint rejection, and rate-limit RPC behavior. It has not run in this environment because PostgreSQL tooling is absent and npm registry fetches fail with `EAI_AGAIN`; first successful CI run is required.

26. **Migration harness syntax review — DONE in source, PARTIAL in execution.** Fixed missing `DECLARE` keywords in two PL/pgSQL test blocks. Two legacy migration headings were normalized for readability only; they were already inside valid block comments. Added source regression coverage. Offline suite now passes 309/309 assertions across 17 suites; harness checks 9/9. Added a mandatory disposable-database opt-in and test-name guard to the runner; refusal behaviour is locally verified. No PostgreSQL execution available in this runtime; require first green CI migration job.


### 24 October 2026 — client-IP trust boundary
- **DONE (source-level):** forwarding headers are rejected by default and require explicit `ZAKARIA_TRUST_PROXY_IP_HEADERS=true` after deployment verification. Missing trust opt-in fails closed; regression checks cover default and opt-in paths.
- **OUTSTANDING:** verify the actual Supabase gateway header chain in a non-production project before setting the flag; full Edge Function/Postgres integration remains unrun.


### Latest continuation pass — 24 October 2026: age-aware Deen content

- ☑ Added signup age input and six product-defined categories: kids (5–12), teens (13–17), youth (18–24), adults (25–44), middle-aged (45–64), elderly (65+). Invalid ages fail validation.
- ☑ Store only the derived category in the profile/auth metadata, not the exact age or date of birth; added unapplied migration `20261024190000_add_age_category_to_profiles.sql`.
- ☑ Pass the selected category to the Edge Function and add presentation-only instructions. Islamic evidence/rulings must not change by age; complex questions still go to qualified scholars.
- ☑ Added a rotating Qur’an verse and hadith of the day with reference, paraphrased meaning, explanation, source links and a tailored reflection for each age category.
- ☑ Added 18 local age/daily-Deen regression assertions; complete offline suite now passes 328/328 across 18 suites. Syntax scan passes for 73 TypeScript/TSX files; heuristic secret scan passes.
- ☐ Still outstanding: full Vitest/typecheck/build unavailable due missing dependencies; apply and test migration only in disposable/non-production Supabase; browser test signup/login and daily display; independent scholarly verification of every curated reference/meaning; UK child-safety, parental-consent, age-assurance, privacy and safeguarding review. The under-13 checkbox is only self-attestation and is not verified parental consent.

- ☑ Extended the disposable PostgreSQL SQL smoke test to accept valid age categories and reject an invalid one; harness source assertions now pass 10/10. PostgreSQL execution still awaits a green CI run.

### 24 October 2026 — daily Deen calendar stability fix

- ☑ Fixed day-of-year selection in `src/features/daily-deen/daily-content.ts` to use UTC arithmetic from the local year/month/day components, preventing the Qur’an/hadith daily rotation from drifting on UK daylight-saving transitions.
- ☑ Added Europe/London regression checks for the 2026 spring and autumn transitions; age/daily-Deen suite now passes 20/20.
- ☑ Verification: offline suite 330/330 assertions across 18 suites; syntax scan 73 files with zero syntax diagnostics; heuristic secret scan passed.
- ☐ Still outstanding: full Vitest/typecheck/build and disposable PostgreSQL migration execution; browser and live Supabase flows; live source verification; qualified scholarly review; UK child-safety/privacy and independent security review. No deployment or hosted database changes were made.

### Main release-gate continuation — 24 October 2026

- **Dependency restoration attempted again:** `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000` failed. The npm log records registry requests failing with `EAI_AGAIN` and npm ending with `Exit handler never called!`; the local npm cache has no cached package payloads. No clean install was achieved.
- **Full Vitest:** BLOCKED — `npm test` reports `vitest: not found`.
- **Full typecheck/build:** BLOCKED — `npm run typecheck` and `npm run build` fail on missing React, React DOM, Babel, Chai and other type definitions from the incomplete dependency tree. Do not treat these as passing checks.
- **Disposable PostgreSQL harness guardrails:** PASS — tested that the runner exits with code 2 before connecting when the explicit opt-in is absent, and also refuses `PGDATABASE=production`.
- **Actual migration/RLS execution:** NOT RUN — `psql`, Docker and Supabase CLI are absent from this runtime. The GitHub Actions workflow has not been run from this workspace.
- **Latest source checks:** `npm run verify:offline` PASS — 330/330 assertions across 18 suites; `npm run syntax:scan` PASS — 73 TypeScript/TSX files with zero syntax diagnostics; `npm run scan:secrets` PASS — heuristic scan only; age/daily-Deen smoke PASS — 20/20; rate-limit privacy smoke PASS — 11/11; saved-conversation DB-hardening source smoke PASS — 12/12.
- **Scope reminder:** these source/mocked checks do not prove the app builds, the SQL executes, live provider/API access works, or browser/auth flows are correct. No hosted service, database, secret or deployment was changed.
- **Next required action:** run `npm ci`, Vitest, typecheck and build in a network-enabled environment, then execute migrations/RLS tests only against a fresh disposable PostgreSQL/Supabase test database and require a green CI run before release.


### 24 October 2026 — chat response privacy/security headers

- ☑ Added `Cache-Control: no-store, max-age=0` and `Pragma: no-cache` to the chat Edge Function's shared response headers, including JSON errors and preflight responses, to reduce the risk of sensitive chat content being stored by browsers or intermediaries.
- ☑ Added `X-Content-Type-Options: nosniff` and explicit UTF-8 JSON content type.
- ☑ Narrowed advertised CORS methods to `POST, OPTIONS`, matching the endpoint's actual supported methods.
- ☑ Added four source-level regression assertions and integrated them into the offline suite.
- ☑ Verification: `npm run verify:offline` PASS — 334/334 assertions across 19 suites; syntax scan PASS — 73 TypeScript/TSX files; heuristic secret scan PASS.
- ☐ Still requires review in a deployed non-production Edge Function; this source check does not establish browser/cache behaviour in production or replace dependency-backed tests.

### 24 October 2026 — Qur'an source redirect hardening

- ☑ Added `redirect: "error"` to both browser-side and Edge Function Qur'an lookups, matching the existing hadith lookup policy. The fixed endpoint no longer silently follows an unexpected HTTP redirect.
- ☑ For an explicit Qur'an reference, failed retrieval now returns a dedicated HTTP 424 response rather than letting the model reconstruct the verse from memory. The frontend displays a clear retry message.
- ☑ Added Vitest regression cases for redirect handling and the 424 user message; expanded the Qur'an provenance smoke suite to 8 assertions.
- ☑ Added `docs/FEATURE-PREVIEW-QURAN-REDIRECT-HARDENING.md` with before/after behaviour previews and the rationale.
- ☑ Verification: `npm run verify:offline` PASS — 336/336 assertions across 19 suites; syntax scan PASS — 73 files / zero syntax diagnostics; heuristic secret scan PASS.
- ☐ Full Vitest remains blocked (`vitest: not found`); live Qur'an API, browser behaviour and deployed Edge Function behaviour remain untested. No deployment or hosted setting changed.


### 24 October 2026 — profile RLS regression coverage

- ☑ Extended the disposable PostgreSQL smoke SQL to check authenticated User A can see only their own profile and cannot update User B's profile; the existing saved-conversation RLS check remains.
- ☑ Added a harness regression assertion so profile read/update isolation checks cannot silently disappear from the SQL test.
- ☑ Local verification: offline suite 339/339 across 19 suites; syntax scan 73 TypeScript/TSX files with zero syntax diagnostics; heuristic secret scan passed.
- ☐ Actual PostgreSQL execution remains outstanding because this runtime has no `psql`, Docker or Supabase CLI. Do not claim live RLS proof until the CI PostgreSQL job or a fresh disposable non-production database passes.

### 24 October 2026 — rate-limit request-order regression coverage

- ☑ Added source regression assertions that missing/untrusted client identity fails closed with HTTP 503 before request-body parsing, and that database rate limiting happens before body parsing and the Groq provider call.
- ☑ Added a guard against straightforward user-message/history/content logging statements in the chat Edge Function source.
- ☑ Corrected the Edge Function's introductory Qur'an lookup notes: explicit-reference retrieval failure returns HTTP 424; it no longer falls through to generated verse text.
- ☑ Added `docs/FEATURE-PREVIEW-RATE-LIMIT-FAIL-CLOSED.md` with before/after behaviour and test limitations.
- ☐ Live gateway-header trust, Supabase RPC execution, PostgreSQL migrations, full Vitest/typecheck/build, and deployed provider tests remain unverified. The new checks are source-level only.

### 24 October 2026 — local-only PostgreSQL runner guard
- **Why:** the destructive migration runner required opt-in and a test-named database but did not reject remote `PGHOST` targets.
- **Before:** a caller could set `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1` and `PGDATABASE=zakaria_test` while accidentally pointing `PGHOST` at a remote host.
- **Implemented:** only `localhost`, `127.0.0.1`, and `::1` are accepted; unsafe hosts exit with status 2 before `psql`. Added executable regression checks for remote-host and production-name refusal.
- **After:** unsafe remote target and `production` database scenarios are rejected before setup. Preview: `docs/FEATURE-PREVIEW-POSTGRES-LOCAL-ONLY-GUARD.md`.
- **Verification:** PostgreSQL harness 13/13; offline suite 341/341 across 19 suites. Actual PostgreSQL migrations remain unexecuted in this runtime.


### 24 October 2026 — PWA app-shell foundation and 20-point roadmap
- **Why:** the requested 20-point checklist includes installability and resilience on older/unstable mobile connections, but offline caching must not persist private chat or account responses.
- **Before:** no manifest, app icon or service worker; navigation depended on network availability.
- **Implemented:** added a UK-English PWA manifest, SVG app mark, production-only service-worker registration, cached app-shell navigation fallback, and a strict cache boundary that bypasses non-GET, cross-origin, auth, REST, API and Supabase Function requests. Only allowlisted static assets are dynamically cached.
- **After:** a compatible browser can install the web app and a previously loaded shell can open offline. AI chat, live timetable, streams, accounts and announcements still require network unless separately implemented with approved data.
- **Roadmap:** added `docs/ZAKARIA-APP-20-POINT-ROADMAP.md`, mapping all 20 requested features to their current state, prerequisites, phased order and release gates. It explicitly distinguishes foundations from live integrations and avoids invented mosque information.
- **Verification:** `scripts/smoke-pwa-offline.mjs` checks 15 PWA/cache-boundary properties. Full offline suite and package integrity results are recorded in the current handoff reports.
- **Outstanding:** restore dependencies, run production build, verify installability and offline fallback in real browsers, and test all supported target devices. No deployment or live source integration was performed.


### Latest continuation pass — 24 October 2026: honorifics and 15-point extension

- ☑ Added a conservative assistant-prose honorific formatter for Allah and Prophet Muhammad; it preserves existing honorifics and is idempotent. It is applied only to assistant message prose, not user messages, error content, separately rendered retrieval/source metadata, Markdown blockquotes, quoted text, inline code, fenced code, or URLs.
- ☑ Added 15 dedicated regression checks for honorific formatting and registered them in the dependency-free verification runner.
- ☑ Added `docs/ZAKARIA-APP-15-POINT-EXTENSION.md` for new requirements 21–35, including explicit implementation gates and a proposed logical schema for timetable revisions, admin settings history, notices, audit events, Imam submissions, child progress, directory listings, volunteer tasks, notifications, donations/Gift Aid, and user preferences.
- ☐ Still outstanding: actual secure Imam queue, admin controls, accessibility toggles, Tasbih, new-Muslim mode, official live data providers, and all child/payment/push/location integrations. No live service or database was changed.
- ☐ Verification/build/browser/live integration results will be recorded after running the current complete offline and syntax suites. The existing dependency-restoration blocker remains a separate release gate.


### Continuation pass — 25 October 2026

- ☑ Added local-only accessibility controls for normal/large/largest typography, high contrast, guarded preference persistence, and reduced-motion support.
- ☑ Added tap-to-explain Islamic vocabulary tooltips for Halaqah, Rakah/Rak'ah, Siparah/Sipara/Juz, Mas'alah and Jama'at. Explanations are plain text and make no network requests.
- ☑ Added a read-only community notices feed for Janazah, traffic, parking and community categories. It has explicit loading/empty/unavailable states, strict response validation, short request timeout, no-store fetches, no stale-cache fallback, and no client-side publishing controls.
- ☑ Added a community-alerts migration with RLS, client read-only grants, publication source-verification metadata, start/expiry handling, and PostgreSQL smoke-test cases. The migration is **not applied** to any database.
- ☑ Added 24 dependency-free assertions for the accessibility/glossary and community-alerts layers; latest full offline result: **397/397 assertions across 23 suites**. TypeScript/TSX syntax scan: **79 files, zero syntax diagnostics**.
- ☐ Full typecheck and Vitest/production build remain blocked because dependencies are absent in this working copy and package registry access has previously failed. The `npm run typecheck` attempt here failed with missing React/Vitest packages; this is not evidence that the project typechecks.
- ☐ PostgreSQL integration tests were not executed because `psql` is not available. Live Supabase, live official prayer/event sources, browser behaviour, and moderator permissions remain unverified.
- ☐ Do not enable real community notices until the migration is reviewed and applied to a disposable test database, a trusted moderation workflow exists, and the mosque/source owner approves the content process.


### Continuation pass — 25 October 2026: server-side scholar escalation

- ☑ Added a deterministic escalation rule in the server-side chat boundary for explicit fatwa requests and messages combining personal-case language with selected high-stakes religious topics.
- ☑ The fixed response declines to decide the case, recommends taking the details to a qualified scholar, warns against posting identifying details, and explains that the local question-prep tool does not submit anything.
- ☑ General educational prompts such as “What is talaq in Islam?” are not escalated solely because they mention a sensitive topic.
- ☑ Added 14 dependency-free assertions and registered the suite in the offline verifier.
- ☐ This keyword guard is not a perfect semantic classifier and is not a live scholar queue. It must be reviewed by a qualified scholar and tested in a deployed staging Edge Function before release.
