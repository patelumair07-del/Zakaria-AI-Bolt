# Zakaria AI patch notes (local review copy)

This archive is a separate working copy derived from the supplied Bolt ZIP. The original ZIP and any local PC folders were not changed. No packages were installed successfully, the complete suite/build could not run, and no Supabase/Groq service was contacted or modified.

## Changes

- Chat hook: retries reuse the original user message; request-generation tokens ignore stale completions after clearing the chat; an in-flight ref blocks rapid duplicate submissions; older requests cannot clear a newer loading state.
- Edge Function request handling: the body is size-limited while streaming, before JSON parsing. `Content-Length` is an early check only; the streamed byte count is authoritative.
- Rate limiting: fails closed with HTTP 503 if the database client or rate-limit RPC is unavailable or returns an unexpected payload, rather than silently allowing provider calls. This requires the rate-limit migration/RPC and service-role configuration to be present before chat will work.
- Oversized-body handling: stream cancellation is best-effort, so a cancellation failure cannot turn the intended HTTP 413 response into a misleading JSON/body error.
- IP identifier: extracted edge-header parsing into a shared helper, rejects missing/blank identifiers with HTTP 503 rather than grouping callers into a shared `unknown` bucket, and added focused regression tests. Also aligned the older pure rate-limit helper to return `null` for missing/blank identity and added tests for blank forwarding headers. The code still reads `x-forwarded-for` / `x-real-ip`; confirm the Supabase edge proxy overwrites these headers before public launch. Header parsing alone cannot make spoofable headers trustworthy.
- `.gitignore`: ignores `.env.*` files except example templates, plus build and coverage outputs.
- README: corrected stale claims that the app has no live-provider path and documented required environment configuration and launch checks.

## Not yet verified

- Full Vitest suite, TypeScript typecheck, production build, browser UX, live provider, Supabase migration/RPC, CORS behavior, and deployed proxy-header behavior. Dependency installation (`npm ci`) stalled in this environment, leaving an incomplete `node_modules`; the full toolchain could not be run.
- A dependency-free Node smoke check passed four assertions for the chat history and request-generation helper functions. This is not a substitute for the Vitest suite or a hook-level integration test.
- Added nine source-reviewed Zakaria/community knowledge records covering official contacts and locations, service overview, official prayer timetable page, Nikah enquiry steps, Madrasah admissions age range, ladies' Islamic classes, published community mission, Tabligh/outreach enquiry boundaries, and the eMasjid Live recordings link. Each record includes its source URL, last-checked date, and an explicit non-endorsement note.
- Put the records in `supabase/functions/_shared/zakaria-knowledge.ts` and reused that same source in both the frontend knowledge retrieval layer and the Supabase chat edge function. Relevant source summaries are now injected into the live AI prompt with URLs; unrelated records are not injected.
- Retrieval is now relevance-ranked by title, keywords and content, and official Zakaria provenance is rejected unless a checked source URL on `zakariamasjid.org.uk` is present.
- Added `docs/KNOWLEDGE-BASE-SOURCES.md` with source links, refresh policy, dynamic-data restrictions, outstanding verification gaps, and the eMasjid Live permission boundary. No audio recordings or transcripts were copied into the project.

## Before deployment

1. Review the diff and run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` in a suitable Node environment.
2. Verify the database migration and `increment_rate_limit` RPC in a non-production Supabase project.
3. Confirm trusted client-IP header behavior in the actual edge deployment; update identifier extraction if needed.
4. Configure secrets in Supabase, never in frontend environment variables.
5. Verify safety behavior with test prompts before making the app public.

## Mosque-service chatbot upgrade
- Added a dedicated service-desk behavior section to both the source prompt and the deployed Supabase edge-function prompt. It covers prayer/Jumu'ah queries, classes and youth activities, Nikah and funeral enquiries, accessibility, volunteering, donations, and community support.
- The assistant is instructed to distinguish verified local facts from general guidance, avoid inventing services/contact details/schedules/fees, give practical next steps when local data is missing, and avoid collecting unnecessary sensitive information. It also clarifies emergency boundaries and that the bot is not a booking, donation, or reporting system.
- Replaced generic chat starter prompts with realistic mosque-service questions and changed the UI notice so it no longer claims that live AI is connected unconditionally.
- At the time of this earlier note, live feeds were not connected; the live official source integration described below now adds a fail-closed prayer timetable fetch and a live events-page availability check. It does not provide service booking, and events remain unverified when the official page does not expose readable structured entries.



## Verified Zakaria knowledge-base continuation — 22 October 2026

- Expanded the shared official-source knowledge base with six source-reviewed records for Rida education listings, WhatsApp communications, events, Shahada enquiries, funeral enquiries, and Ask Imam enquiries.
- Frontend retrieval and the Supabase edge function both consume the shared record file.
- Corrected outdated prompt text that claimed all Zakaria knowledge modules were empty.
- Added guardrails for suspicious external links seen on official pages; no third-party invite/payment/download links were added.
- Added source review notes and live-data limitations to `docs/KNOWLEDGE-BASE-SOURCES.md`.


## Live official source integration (22 October 2026)
- Added `supabase/functions/_shared/official-live-data.ts` to fetch the official homepage for prayer-time questions and the official events page for event/announcement questions.
- Prayer times are returned to the model only when a complete table is parsed and its displayed date matches today's `Europe/London` date. Missing/stale/invalid data fails closed.
- Events are not invented: current official page placeholder is reported as unreadable event data, explicitly not proof that there are no events.
- Added parser regression tests for valid, stale, incomplete and malformed prayer tables and timezone date handling.
- No live service was deployed or changed.


## Live-source hardening continuation (22 October 2026)
- Hardened official HTML retrieval: redirects are handled manually, only HTTPS requests to the exact official host are allowed at every hop, off-domain redirects are rejected before following them, content types are checked, and response bodies are read incrementally with a hard byte cap (including when `Content-Length` is absent).
- Added date-intent protection for prayer questions. Requests for tomorrow, yesterday, another named weekday, or a different explicit date no longer receive today's timetable context. Requests that name today's weekday/date can still use the current-day validation path.
- Added regression tests for future-date routing, off-domain redirect rejection, and oversized responses without `Content-Length`.
- Dependency-free smoke checks passed for the parser and date intent. Full Vitest suite/build remain unverified because dependencies are incomplete; live deployment remains untouched.

## Structured live events parser and integration probe (22 October 2026)
- Added `parseOfficialEventsHtml`, which only accepts structured event cards with a valid machine-readable date, excludes past/undated/invalid entries, deduplicates titles/dates, caps output at eight entries, and labels the official events page as the source.
- The live chat now supplies validated event title/date pairs when available. It explicitly forbids inferring venue, speaker, time, booking or cancellation status from sparse cards. If the official page still renders its shortcode placeholder, the assistant explains that current event data could not be verified rather than claiming there are no events.
- Added tests for nested card markup, past and undated events, invalid dates, shortcode placeholder, oversized pages and edge-context integration.
- Added `npm run check:zakaria-live`, a network-enabled integration probe for maintainers to run against the actual official pages before deployment. Event support covers JSON-LD `Event` entries only when the organiser is Zakaria or the event URL is on the exact official HTTPS host, plus date-bearing CMS event cards.
- The web-visible official homepage snapshot for 22 October 2026 exposes a dated prayer table; the official events page currently exposes `[trx_sc_events ...]` rather than readable event cards. Direct raw HTTP retrieval from this container failed due DNS/network restrictions, so the live probe could not be completed here. Do not treat this as production integration certification.

## Continued validation — 22 October 2026
- Added `npm run smoke:zakaria-live` for an offline, dependency-free parser smoke test. The 11 assertions passed, but this is fixture-only and not a substitute for the network-enabled `npm run check:zakaria-live`.
- The network-enabled live check was run and failed closed because this environment cannot retrieve the official host. Official page evidence remains: homepage web extraction exposes today's dated timetable; `/our-events` shows the shortcode placeholder rather than structured upcoming events.
- Re-attempted dependency installation and the production build. `npm ci` stalled, and `npm run build` cannot compile because React/Babel type packages are missing. No app deployment or live service change was attempted.
- Updated the demo response wording to “Da'wah and Tabligh” as requested.


## Continued verification — 22 October 2026
- Updated the offline live-source smoke fixture to match the exact CMS shortcode placeholder visible on the official Zakaria events page.
- The 11-assertion fixture smoke test passes. Direct live fetch, full app build and real chat remain blocked by this environment's DNS/registry access and incomplete dependency installation; see `VALIDATION-REPORT.md`.

- Fixed the unconfigured local chat path: missing Supabase frontend settings now raise the dedicated not-configured error, allowing the existing clearly labelled demo fallback to work instead of surfacing a generic failure. Added a regression test.
- Added Windows and macOS/Linux local launch scripts that install locked dependencies and start Vite; they do not deploy or alter any hosted services.

## Official-source integration tests — 22 October 2026
- Added `npm run test:zakaria-live-integration`, a dependency-free test of the actual official-source fetching/context function with mocked HTTP responses.
- All 8 integration assertions pass: valid dated prayer table; stale timetable fails closed; off-domain redirect is not followed; network failure returns a safe fallback; event shortcode does not become invented events; structured event title/date retain strict detail limits; future-date prayer requests do not fetch/reuse today's times; unrelated questions do not trigger network fetches.
- This is mocked HTTP integration coverage, not a live-site test. `npm run check:zakaria-live` still requires outbound network access and remains unverified in this restricted environment.


## Verification runner — 22 October 2026

- Added `VERIFY-ZAKARIA-AI.bat`, a one-click Windows verification runner that installs locked dependencies, executes both dependency-free live-source test suites, attempts the actual official-site check, runs type checking and standard tests, and attempts the production build. It captures full command output in `VERIFICATION-REPORT.txt`.
- The runner labels failures as failed/blocked rather than treating network or dependency failures as passes. It does not deploy or change any hosted service.


## Provider configuration regression coverage — 22 October 2026

- Split the frontend configuration regression test into two focused cases: missing `VITE_SUPABASE_URL` and missing `VITE_SUPABASE_ANON_KEY`. Each must raise `ProviderNotConfiguredError` so the chat hook can safely use its labelled demo fallback when the live backend is not configured.
- Dependency-free live-source integration tests: 8/8 passed. Parser smoke assertions: 11/11 passed. The Vitest provider test suite itself remains unrun because the installed dependency tree is incomplete and the npm registry is unreachable from this workspace.

## Follow-up work — account data groundwork (22 October 2026)

- Added `supabase/migrations/20261022180000_add_private_user_profiles_and_saved_chats.sql` with minimal user profile fields and saved conversations, RLS enabled, per-user policies, anonymous grants revoked, and cascade deletion tied to Supabase Auth user deletion.
- Historical draft: age band and gender were once considered optional. Latest privacy-minimisation pass removed both from the unapplied profile migration; only display name is stored in the profile schema.
- Added `docs/ACCOUNT-DATA-FOUNDATION.md` with explicit implementation and privacy gates.
- At the time of this entry, the migration was schema groundwork only and no account UI existed. The later account scaffold update below supersedes the UI status; the migration remains undeployed and no live database was changed.
- `npm ci` was attempted again but timed out in this environment; full TypeScript/test/build checks remain blocked.


## Account scaffold follow-up (22 October 2026)
- Corrected the account status: optional signup/sign-in/sign-out and profile editing are implemented as an unverified frontend scaffold; the migration is not deployed.
- Added mocked account API tests (11 cases) and hardened validation of restored local auth sessions. The test source was syntax-transpiled but could not be executed because dependency installation is blocked.

## Account API reliability pass — 22 October 2026
- Hardened sign-out so local session data is cleared even if the network is unavailable or local Supabase configuration is missing; server-side revocation is still reported as unconfirmed in that case.
- Added client-side profile-name validation matching the database's 1–80 character constraint and trim whitespace before saving.
- Expanded the mocked account API suite from 11 to 15 authored cases, including network-failed sign-out and profile-name boundary checks.
- PASS: TypeScript syntax transpilation for the four changed application/test files.
- NOT RUN: Vitest execution remains blocked because the workspace dependency tree is incomplete (`vitest` unavailable). These tests are authored, not passed.

### Account sign-up validation follow-up (22 October 2026)
- Centralised display-name validation and trimming, applying it before both account creation and profile saves.
- Added two tests to ensure blank and overlong sign-up names are rejected before any network request; account API test file now contains 17 authored tests.
- Re-ran the dependency-free parser and mocked official-source integration checks (11/11 and 8/8) and syntax transpilation for the four changed TypeScript/TSX files.
- Full Vitest/typecheck/build remain blocked because `npm ci` did not complete in this environment.
- Additional verification: custom dependency-free runtime smoke harness passed 7 direct account API assertions using transpiled source. This is separate from Vitest, which remains unavailable.

## Chat privacy and input reliability pass (22 October 2026)
- ADDED: visible privacy guidance explaining that prompts are sent to the configured AI service, chats are not currently saved as account history, and users should avoid passwords or sensitive personal information.
- ADDED: a conversation toolbar with question count and a clear-conversation control. Clearing calls the existing generation invalidation path so a late response from an earlier request cannot repopulate a cleared chat.
- ADDED: a visible 2,000-character counter and textarea maximum aligned with the Supabase edge function's server-side message limit.
- HARDENED: the chat hook validates messages before provider calls, including when prompts arrive from non-textarea UI pathways; validation errors are not retryable.
- ADDED: a unit test for the shared input limit and validation boundaries.
- PASS: dependency-free parser fixtures (11/11) and mocked official-source integration checks (8/8).
- BLOCKED: complete typecheck/Vitest/build remain blocked because this workspace has an incomplete dependency tree. No UI browser test or live provider test was performed.
- NO CHANGE: no deployment, hosted database, paid service or external account was touched.


### Islamic citation reliability hardening (23 October 2026)
- Extended the client-side and server-side citation scanners to flag explicit hadith numbers and specific statements attributed to the Prophet or to a hadith, because no hadith retrieval/verification pipeline is implemented yet. These findings trigger the existing safe fallback rather than leaving unverified attributions visible.
- Fixed a false-positive edge case where a clock time such as `3:15 PM` could be interpreted as a Qur'an reference merely because the response also mentioned a Qur'an lesson.
- Added regression tests for hadith number patterns, prophetic attribution wording, general non-quotation descriptions, and the clock-time case.
- This is a narrow pattern-based guard, not a religious fact-checker: it cannot validate paraphrases, quote accuracy, tafsir, or fiqh reasoning. Tests authored; full Vitest/typecheck/build still depend on restoring project dependencies.


Islamic answer provenance hardening (23 October 2026): the frontend scanner and mirrored Supabase Edge scanner now flag explicit hadith numbers and specific prophetic/hadith attribution wording while hadith retrieval is unavailable. A false-positive case that interpreted “3:15 PM” as a Qur’an reference in religious context is corrected. Added scanner regression tests and a dependency-free smoke script (`scripts/smoke-islamic-citation-safety.mjs`). The smoke script passed 11/11 assertions; syntax transpilation passed for the touched TS/TSX sources. These pattern checks are not a religious fact-checker. Full Vitest, typecheck, and production build remain blocked/unverified because project dependencies are incomplete; no deployment or database migration was performed.


## 2026-10-23 — Single canonical citation-safety implementation

- Moved citation scanning and the conservative citation fallback into `supabase/functions/_shared/citation-safety.ts`.
- The Supabase Edge Function imports this shared module directly; the frontend safety entry point re-exports the same implementation. This removes the previously duplicated scanner logic that could drift between production and tests.
- Added a smoke assertion that the frontend entry point and shared module expose the exact same scanner/fallback functions.
- Verification: Islamic citation smoke checks, official-source parser fixtures, and mocked official-source integration checks pass. Full TypeScript/Vitest/build verification remains blocked by incomplete dependencies and has not been claimed.

## Qur'an retrieval provenance and response validation — 23 October 2026
- Corrected source attribution: the quoted English translation is retrieved from alquran.cloud, so the citation now points to the exact API endpoint/edition used instead of implying quran.com supplied the returned payload.
- Hardened response validation in both the frontend lookup utility and the Supabase Edge Function: require JSON content type, successful API status code, the requested surah/ayah, the configured `en.sahih` edition, non-empty translation text, and a bounded translation payload.
- Kept the lookup timeout active through response-body parsing, rather than clearing it as soon as HTTP headers arrive.
- Added Vitest regression cases for wrong translation edition, empty/oversized text, non-JSON responses, and invalid API status. These are authored tests; Vitest remains unavailable in this environment.
- PASS: dependency-free runtime harness against transpiled lookup source passed 6/6 checks, including exact source URL provenance, edition/text rejection, invalid-reference no-network behavior, and non-JSON rejection.
- NOT VERIFIED: full typecheck, Vitest, production build, and live alquran.cloud retrieval remain unverified. No deployment or hosted configuration was changed.


## Shared Qur'an reference parsing (23 October 2026)
- Moved numeric reference-pattern parsing into `supabase/functions/_shared/quran-reference.ts`, used by both the browser and Supabase Edge Function to reduce parser drift.
- Fixed a lookup-trigger false positive: clock times such as `3:15 PM` and `at 3:15` no longer trigger Qur'an retrieval. Explicitly labelled references such as `verse 3:15` remain supported.
- Added three Vitest regression cases and a dependency-free smoke runner (`scripts/smoke-quran-reference-parser.mjs`) with 6 assertions.
- Added the Qur'an parser and Islamic citation safety smoke scripts to `VERIFY-ZAKARIA-AI.bat`.
- PASS: dependency-free Qur'an reference parser smoke assertions 6/6; parser fixture and mocked official-source integration checks are rerun separately.
- Full Vitest/typecheck/build and live API checks remain unverified because the local dependency installation and outbound network are unavailable. No deployment or hosted database migration was performed.
- Follow-up verification run on 23 October: Qur'an reference parser smoke 6/6; Islamic citation safety 12/12; official-source parser 11/11; mocked integration 8/8. Syntax transpilation passed for four changed TS files; full typecheck/Vitest/build remain blocked by incomplete dependencies.

## Qur’an retrieval provenance terminology — 23 October 2026

- Replaced the potentially overbroad “VERIFIED QUR’AN SOURCE” prompt-block label with “RETRIEVED QUR’AN TRANSLATION SOURCE” in frontend formatting and the Supabase Edge Function.
- Clarified that the application confirms a returned translation/reference/edition, not scholarly verification of tafsir, interpretation, or the user’s argument.
- Updated source URL tests to expect the actual `api.alquran.cloud/v1/ayah/{surah}:{ayah}/en.sahih` endpoint instead of a stale Quran.com page URL.
- Added `scripts/smoke-quran-provenance.mjs` and `npm run smoke:quran-provenance`; it checks frontend/edge label consistency and URL expectations. Result: 4/4 assertions passed.
- Re-ran dependency-free checks: Qur’an parser 6/6, citation safety 12/12, official-source parser 11/11, mocked official-source integration 8/8. TypeScript syntax transpilation passed for eight changed TS files.
- Full Vitest, typecheck, production build, and live API/site checks remain unverified because dependencies are incomplete and no live services were changed. No deployment or database migration was performed.


## Structured Qur’an translation provenance in chat — 23 October 2026

- Extended the server response and frontend types with explicit provenance fields: source kind, language, retrieval provider, and a retrieval-only scope marker.
- Passed those fields through the live provider instead of leaving the UI to infer the source type from a URL.
- Updated the chat source display to say “View retrieved source” and explain that retrieval does not independently verify tafsir or interpretation.
- Added focused provider passthrough assertions and expanded `smoke:quran-provenance` to check server metadata and UI wording.
- These changes improve transparency but do not verify the translation independently, add Arabic text, or implement hadith retrieval. Full Vitest/typecheck/build and live service checks remain unverified. No deployment or hosted configuration changed.

- Latest verification after structured source-provenance UI changes: `smoke:quran-provenance` 6/6, `smoke:quran-reference` 6/6, `smoke:islamic-citation-safety` 12/12, official-source parser 11/11, mocked official-source integration 8/8. Full Vitest/typecheck/build remain unverified.


LIVE PROVIDER RESPONSE VALIDATION UPDATE (23 October 2026)
- ADDED: `src/zakaria-ai/provider/response-validation.ts` validates the Edge Function response envelope before the chat consumes it. Unknown modes, empty responses, and responses over 20,000 characters are rejected with a safe provider error.
- ADDED: optional Qur’an source metadata is only surfaced when the link is HTTPS on the exact `api.alquran.cloud` hostname, has no credentials/query/fragment, and matches the expected `/v1/ayah/{surah}:{ayah}/en.sahih` path. Malformed source metadata is dropped without discarding an otherwise valid answer.
- ADDED: Vitest coverage for valid responses, malformed/oversized payloads, suspicious source URLs, malformed optional metadata, and explicit not-configured fallback. Vitest could not be run because dependencies are incomplete.
- ADDED: dependency-free smoke check: 6/6 passed. Existing smoke checks passed: Qur’an provenance 6/6, reference parser 6/6, citation safety 12/12, official-source parser 11/11, mocked official-source integration 8/8.
- BLOCKED: `npm ci` timed out; `tsc -b` is blocked by missing type definition packages (React, Babel, Chai and others). Production build and browser tests remain unverified. No hosted service changes or deployment.

## Live provider response-body safety follow-up — 23 October 2026
- BOUNDED: the frontend live provider now reads successful Edge Function responses as a stream and stops consuming once the response exceeds 96 KiB, before JSON parsing. This protects against oversized JSON bodies that a post-parse content-length check would not prevent.
- FIXED: the 35-second request timeout remains active while response-body bytes are consumed; an abort during body reading now produces the timeout message.
- FIXED: restored the `AiProviderResponse` type import used by the provider return signature, a compile issue that syntax-only transpilation cannot detect.
- UPDATED: provider response smoke assertions increased to 8/8, including body-size and timeout-lifetime guard checks. Syntax transpilation passed for five provider/type TS files.
- BLOCKED: registry requests fail with DNS `EAI_AGAIN`; the npm cache is empty and project dependencies are incomplete. Full semantic typecheck, Vitest, production build, and browser verification remain unverified.
- ADDITIONAL CHECK: isolated strict TypeScript semantic checking passed for the response validator, live provider, provider contract types, and chat message types. This targeted result does not establish that the full application compiles.

## Dependency and verification recheck — 23 October 2026
- PASS: all dependency-free suites rerun: provider response safety 8/8, Qur'an provenance 6/6, Qur'an reference parser 6/6, Islamic citation safety 12/12, official-source parser 11/11, mocked official-source integration 8/8 (51 assertions total).
- PASS: TypeScript parser reported no syntax diagnostics across 64 TS/TSX files; isolated strict semantic check passed for the live provider, response validator, and relevant contracts. Neither result is a full project typecheck.
- BLOCKED: npm registry DNS lookup returns `EAI_AGAIN`, npm cache has zero package content, Vitest is missing, and full `typecheck`/`build` stop on missing type definitions. Live mosque-site fetch remains unavailable and correctly reports data as unverified.
- Full reviewer hand-off remains blocked until dependency restoration, complete Vitest/typecheck/build, browser checks, and live-service checks can be run in a network-enabled environment.

## Dependency/network verification recheck — 23 October 2026
- Re-ran all six dependency-free smoke/mocked integration suites: 51/51 assertions passed.
- Global TypeScript transpile-only syntax check: 62/62 non-declaration TS/TSX files had no syntax diagnostics.
- Targeted strict semantic check passed for the live provider, response validator, and shared provider/chat types. This is not a full app typecheck.
- npm registry access still fails with DNS `EAI_AGAIN`, so dependencies cannot be restored here. Vitest, full typecheck/build, browser UI, and live service checks remain blocked/unverified. Reviewer status stays NOT READY.
- Fresh command attempt confirms `npm run test` cannot start (`vitest: not found`); `npm run typecheck` and `npm run build` stop on missing React/React DOM/Vitest modules and Vite environment types. Treat full app typecheck/build as blocked, not passed.

## 23 October 2026 — Editable reviewer hand-off
- The reviewer package now contains the complete `Zakaria-AI-Bolt-main/` source tree directly, so reviewers can edit code and documentation without first extracting a nested project archive.
- Added `EDITING-THE-PROJECT.md` at the reviewer-package root with working-copy, credential-safety, test-reporting, and change-return instructions.
- Kept deployment, hosted configuration changes, live migrations, production data access, and paid-service setup outside the review permission.


## Live provider request and fallback recovery (23 October 2026)
- FIXED: the browser's Supabase Edge Function request now includes the public `apikey` header as well as the bearer header expected by the gateway.
- FIXED: trailing slashes and surrounding whitespace are removed from `VITE_SUPABASE_URL` before appending the Edge Function path, preventing a double-slash endpoint.
- FIXED: the chat no longer permanently caches a `not-configured` response as a session-wide demo-only state. Each new turn rechecks the live provider, so configuration changes can recover without a full page reload. Demo fallback remains limited to an explicit not-configured response; provider/network errors remain visible.
- ADDED: mocked provider regression test for request URL/header behavior; expanded dependency-free provider smoke checks to 10/10.
- PASS: all six dependency-free smoke/mock suites now pass 53/53 assertions; global TypeScript syntax transpilation passed for 62 TS/TSX files; isolated strict typecheck passed for the provider/response/chat contract graph.
- BLOCKED: full Vitest, full project typecheck, production build, browser UI, and live Supabase/AI checks still cannot be run because npm registry access fails with `EAI_AGAIN` and no npm cache content is available.
- NO DEPLOYMENT: no hosted database migration, production deployment, paid service, or hosted configuration was changed.


## Explicit saved-conversation UI (23 October 2026)
- ADDED: signed-in users can explicitly save the current conversation, list up to 20 saved conversations, load a saved conversation, and delete an individual saved conversation. The feature uses Supabase PostgREST with the current user's bearer token and depends on the included RLS migration being reviewed and applied separately.
- ADDED: saved records include only completed user/assistant messages, are capped at 100 messages, and derive a short title from the first user question. Loading validates message shape/status/length and allowlists Qur’an source links before rendering. IDs are UUID-validated before delete requests.
- ADDED: `src/features/saved-conversations-api.test.ts` covers RLS-oriented request headers, malformed rows/messages, save filtering/title generation, unsafe source URLs, delete ID validation, and API failures. Vitest could not be run here.
- FIXED: loading a saved conversation invalidates any in-flight chat request so a stale response cannot be appended to the loaded conversation.
- LIMITATION: password reset and account deletion remain unimplemented; the migration is not applied and no live auth/RLS tests have run. Do not use real personal data until those controls and privacy requirements are reviewed.


## Secure account deletion source (23 October 2026)
- ADDED: `supabase/functions/zakaria-account-delete/index.ts` verifies the supplied bearer token with Supabase Auth and deletes only the authenticated user via a server-side service-role client. It does not accept a user ID in the request body and fails closed if required server secrets are missing.
- ADDED: function configuration explicitly enables JWT verification. The account UI requires the user to type `DELETE` before showing the permanent action and explains that the profile/saved conversations cascade with the auth user when the migration is applied.
- ADDED: client API and mocked tests for confirmed deletion/session clearing and unconfirmed deletion/session preservation; dependency-free source-safety smoke suite passes 8/8.
- NOT DEPLOYED/NOT TESTED: no service-role key, Supabase project, migration or Edge Function was configured or deployed. The function and database cascade require a non-production end-to-end security test before use with real accounts. Password reset remains outstanding.


## Password recovery source (23 October 2026)
- ADDED: sign-in UI can request a password-reset email through Supabase Auth and presents an account-enumeration-safe confirmation message. Recovery links are handled from the `type=recovery` URL fragment; the fragment is removed from browser history and the access token is kept only in component memory.
- ADDED: recovery form requires matching passwords of 8–128 characters and updates the password through Supabase Auth with the recovery token; any old local session is cleared after success. A back-to-sign-in control is available if the link has expired.
- ADDED: mocked account API tests and a 7/7 source-safety smoke suite. Live email delivery and password changes remain untested; configure the app origin in Supabase Auth redirect allowlist.


## Password recovery hardening follow-up (23 October 2026)
- FIXED: password-reset redirect URLs are now restricted to HTTP(S), cannot include credentials/fragments, and must match the current app origin when called in the browser, reducing open-redirect risk.
- ADDED: expired recovery links can be dismissed with a back-to-sign-in control.


## Core account functionality consolidation (23 October 2026)
- Source now includes explicit saved conversation persistence, password reset/recovery, and a secure server-side account deletion endpoint with typed confirmation. See `docs/ACCOUNT-DATA-FOUNDATION.md` for setup and safety boundaries.
- These are not live features yet: the migration and function are not deployed, the app origin must be allowlisted for recovery, and real Supabase Auth/RLS tests have not run. Password reset and deletion must be verified in a non-production project before real account use.
- Latest local verification: 76/76 dependency-free smoke/mock assertions, syntax-only transpilation across 66 TS/TSX files, and isolated strict checks for provider/chat/account/saved-chat API modules. Full Vitest/typecheck/build remain blocked by missing packages and registry DNS failure.


## Islamic-only topic boundary — 24 October 2026
- ADDED: shared deterministic topic gate for Islam, the Deen, Islamic practice/ethics/history, and verified Zakaria community questions. Unrelated worldly requests are refused with a concise invitation to reframe from an Islamic perspective.
- ENFORCED: chat UI blocks out-of-scope questions before either live provider or demo fallback; the Supabase Edge Function independently blocks them before provider calls and official-source fetches. This server-side guard prevents callers bypassing the UI.
- ALLOWED: greetings, short contextual follow-ups to recent Islamic questions, and emergency/safeguarding disclosures. Explicit worldly requests do not inherit scope from earlier Islamic discussion. Emergency language receives brief safety guidance.
- UPDATED: frontend and edge system instructions now explicitly prohibit answering unrelated worldly questions. Added `docs/ISLAMIC-ONLY-SCOPE.md`, Vitest coverage, and `npm run smoke:islamic-topic-scope`.
- PASS: topic-scope smoke assertions 29/29; provider-response smoke 11/11. Full dependency-free regression suite results are recorded in `VERIFICATION-REPORT.txt`.
- LIMITATION: this is a conservative keyword/pattern gate, not a semantic classifier; ambiguous questions may need rephrasing. Full Vitest, application typecheck, production build, browser tests and live-service tests remain blocked/unverified because npm dependencies cannot be restored in the current environment.
- NO DEPLOYMENT: no hosted function, database migration, paid service or hosted configuration was changed.

## Knowledge-base and community pathways upgrade — 24 October 2026
- ADDED: separate source-linked profiles for Rida Boys High School, Rida Girls High School and Rida Early Years Nursery, each pointing to its own allowlisted official site and using `official-rida` provenance.
- EXPANDED: Zakaria Madrasah, SEND Madrasah, Sanatain adult Islamic learning, Zakaria Education Centre and existing mosque service enquiry records. Current timetables, admissions, capacity, fees and local Tabligh arrangements remain unconfirmed unless checked live.
- ADDED: three educational Da'wah/Tabligh knowledge records covering respectful invitation, character, and sharing knowledge responsibly. These are not fatwas and do not establish current local group schedules.
- FIXED: Tabligh knowledge module was empty; it now retrieves the curated shared records. The Edge Function context builder now safely handles text references as well as URL references.
- FIXED: official provenance validation now accepts only the allowlisted official Rida domains for institution-owned profiles, while retaining the official Zakaria domain requirement for mosque records.
- UPDATED: topic scope and UI pathway cards/prompts now cover Rida, Madrasah/SEND/adult learning, Da'wah and mosque service enquiries. Direct worldly tasks remain refused, including the tested sports-score framing attempt.
- PASS: 190/190 assertions across eleven dependency-free smoke/mock scripts; syntax transpilation of 68 TS/TSX files; strict targeted typecheck for shared knowledge retrieval/types, topic scope, pathways and frontend instructions.
- BLOCKED: `npm ci` timed out again. Vitest, full app typecheck and build remain blocked by missing dependencies. No live deployment or hosted changes were made.

## 24 October 2026 — Six Points and Five Masjid A'maals

- Added 13 shared source-linked Tabligh records: Six Points overview and individual records for Imaan/Kalimah, Salah, Ilm/Dhikr, Ikram-ul-Muslimeen, Ikhlas-e-Niyyat and Da'wah/Tabligh; Five Masjid A'maals overview and individual records for monthly three-day jamaat, weekly Umumi Gasht, daily Ta'leem, daily Da'wah effort and daily Mashwara.
- Added the detailed guide `docs/TABLIGH-SIX-POINTS-AND-FIVE-AMAALS.md` and external source provenance in `docs/KNOWLEDGE-BASE-SOURCES.md`.
- Updated frontend and Edge Function instructions, pathway prompts and demo-mode answers so these topics are distinct and discoverable.
- Added guardrails: the Six Points are not the Five Pillars or the entirety of Islam; the Five A'maals are movement-specific organisational practices, not universal legal obligations; 2.5 hours is not described as universal fard; gasht must respect consent, privacy and safeguarding; current Zakaria schedules are not assumed.
- Validation: knowledge/source/scope smoke 126/126; all 11 dependency-free smoke/mock suites 240/240; 13 isolated retrieval queries passed; targeted strict TypeScript checks and 68-file syntax scan passed. Full Vitest/build/browser/live integration remains blocked/unverified.


## Knowledge provenance hardening — 24 October 2026

- Retrieval now fails closed unless every record has a non-empty source reference and an explicit review date. Approval metadata alone is not enough to make a record retrievable.
- URL sources must use HTTPS. Official Zakaria records must use the exact `www.zakariamasjid.org.uk` host; Rida school records must use the exact allowlisted school host. This avoids accidental acceptance of deceptive lookalike subdomains.
- Text-only primary references remain available for educational Tabligh records only when the citation is non-empty and the record has a review date. Added the missing review dates to three existing Tabligh reference records.
- Added regression cases for missing provenance, missing review dates, insecure/malformed URLs, blank text citations, and lookalike Rida domains. These Vitest tests are authored but the Vitest runner remains unavailable in this workspace.
- Added `scripts/smoke-knowledge-provenance.mjs` and `npm run smoke:knowledge-provenance`. It checks all 39 shared records for required metadata, checks official source hosts, and verifies that the source contains the fail-closed gate. Result: 8/8 assertions passed. This is a metadata/source-guard check, not an independent scholarly audit.
- All 12 dependency-free smoke/mock suites passed after this change: 248/248 assertions. These do not replace Vitest, browser, provider-backed, database, or deployment testing.
- The live official-source check was attempted again on 24 October 2026 but this workspace could not retrieve the official homepage or events page. Current prayer times and events remain unverified and must not be invented.
- Full app verification remains blocked because dependencies are unavailable (`vitest: not found`; React/type packages missing). Status remains **NOT READY** for full reviewer sign-off or production use.


## Continuation — exact-reference hadith lookup and final offline sweep (24 October 2026)

- Added a server-only Sunnah.com exact-reference lookup path, source metadata and allowlisted source links in the chat UI/saved conversations. It serves one explicit number from six collection slugs and returns the source record directly, so an LLM cannot alter the retrieved text. No authenticity grade is inferred. The key remains a server-side secret (`SUNNAH_COM_API_KEY`).
- Added mocked/source integration assertions for lookup parsing, key absence, exact matching response schema, no fabricated grade, failures, redirects, source URL restrictions, runtime allowlisting and the Edge Function boundary; latest hadith suite is 15/15. Updated the topic guard so short supported collection-number references such as “Bukhari 1” reach the lookup.
- Updated source-safety wording to distinguish “no source retrieved for this generated response” from the availability of a separate exact-reference path. Historic counts earlier in this file are superseded by the latest `VERIFICATION-REPORT.txt`.
- Latest offline aggregate: **268/268 across 13 suites**. Syntax scan: **69 TS/TSX files, zero syntax diagnostics**. Targeted strict TypeScript check for the new shared lookup/provider metadata passed.
- Remaining release blockers: approved/live-tested Sunnah.com API access and qualified content review; direct live Zakaria source retrieval; dependencies for full Vitest/typecheck/build; browser and non-production Supabase/Auth/RLS/security tests; mosque representative approval; eMasjid rights-holder permission; final owner review/deployment approval.


## Continuation — runtime allowlisting and profile data minimisation (24 October 2026)

- Added runtime checks in the hadith lookup so collection slug, collection label and canonical positive integer number must match the explicit allowlist before any fetch. This defends the boundary even if future JavaScript callers bypass TypeScript types.
- Removed stale model instruction that claimed specific hadith references could not be verified at all, while preserving fail-closed behaviour for unsupported/topic-based requests.
- Extended the hadith smoke suite to 15/15 and re-ran the aggregate offline suite: 268/268 assertions across 13 suites.
- Removed age-band and gender fields from the unapplied account-profile migration because the current account UI does not collect them and no necessary purpose has been approved. Added a regression guard and updated data-minimisation documentation.
- Rebuilt and integrity-checked both editable source and reviewer ZIPs. Full release gates remain blocked by dependency/network, live-service and external-review requirements.


## 24 October 2026 — saved-conversation database hardening

- Added `supabase/migrations/20261024160000_harden_saved_conversations.sql`. It validates saved message JSON on insert/update, bounds arrays to 100 messages and serialized payloads to 250 KB, enforces the current message shape (id, user/assistant role, 1–2,000 character content, demo/live status, numeric timestamp), requires source metadata to be an object when present, and updates `updated_at` automatically.
- Added `scripts/smoke-saved-conversation-db-hardening.mjs` (6 assertions), registered it as `npm run smoke:saved-conversation-db`, and included it in `npm run verify:offline`.
- Updated the verification/readiness/blocker/chronological tracker documents.
- Important: these are SQL source checks, not PostgreSQL execution. The migration has not been applied to a hosted project and must be reviewed/tested in non-production Supabase before release.


## Rate-limit privacy hardening (24 October 2026)

- Added server-side HMAC pseudonymisation of the transient client identifier using the existing server-only Supabase service-role key before it reaches the rate-limit database. Raw IP values are no longer inserted by the updated Edge Function.
- Added `20261024170000_privacy_harden_rate_limit_identifiers.sql`: rejects non-HMAC identifiers, removes legacy raw-address counters, indexes time windows, and bounds retained rate-limit state to recent windows during normal traffic.
- Added a nine-assertion dependency-free regression suite and wired it into `npm run verify:offline`.
- Important deployment order: deploy the updated Edge Function, then apply the migration. The trusted-proxy header guarantee still needs checking in a non-production Supabase deployment.
- Not verified: live SQL execution, deployed header trust, full dependency-backed tests/build, or production deployment.


## Saved-chat source metadata validation — 24 October 2026

- Hardened `20261024160000_harden_saved_conversations.sql` so the database validates saved Qur’an source metadata against the exact HTTPS `api.alquran.cloud` translation path and checks the retrieval-only/provider markers. Hadith metadata must use one supported Sunnah.com collection-number path, the expected provider/retrieval markers, and a bounded source-reported grade if provided.
- Added explicit string checks for source URLs to ensure missing JSON fields cannot slip through a SQL three-valued-logic `NULL` comparison.
- Expanded the migration source-structure suite from 6 to 9 assertions. The SQL remains unapplied and still needs real PostgreSQL tests in a dedicated non-production project.


## User-facing privacy disclosure and account-copy correction — 24 October 2026

- Added accessible, expandable `src/components/PrivacyNotice.tsx` in the account section. It describes when messages may reach the configured AI provider, what specific Qur’an/hadith reference lookups send to their source, explicit saved-chat handling, localStorage session-token risks, and the fact that account deletion and rate-limit retention have not been live-verified.
- Updated the chat privacy note to link to the disclosure, and corrected the stale account-panel footnote that said password reset was not implemented even though request/recovery flows exist in source.
- Added `scripts/smoke-privacy-disclosure.mjs` with 9 assertions and registered it in the consolidated offline suite. The disclosure is not a legally approved privacy policy.


## Rate-limit window validation follow-up — 24 October 2026

- The RPC migration now rejects null or malformed HMAC identifiers and invalid rate-limit window starts (null, negative, non-minute-aligned, or implausibly future).
- Added a migration-source regression assertion; the rate-limit privacy suite is now 10/10.
- Latest dependency-free verification is 298/298 across 16 suites; syntax scan is 70 TypeScript/TSX files with zero syntax diagnostics; heuristic secret scan passed.
- This does not replace a PostgreSQL migration run or gateway-forwarding trust test in non-production Supabase.


## 24 October — PL/pgSQL migration syntax correction

- A direct review of `20261024160000_harden_saved_conversations.sql` found two missing semicolons after `END IF` statements. Corrected both before any hosted application.
- Added a regression assertion that rejects unterminated `END IF` statements. Saved-conversation DB hardening suite is now 12/12; consolidated offline suite is 299/299 across 16 suites.
- This demonstrates why source-pattern checks are not equivalent to executing migrations. The migration remains unapplied and must be tested against PostgreSQL in a disposable non-production Supabase project.

## Main release-gate follow-up — 24 October 2026

- Added `.github/workflows/ci.yml` with a network-enabled CI job that installs the locked npm dependencies and runs Vitest, project typecheck, production build, offline verification, syntax scan and secret-hygiene scan.
- Added a separate disposable PostgreSQL 16 CI job. `scripts/test-postgres-migrations.sh` creates a minimal Supabase-compatible auth schema/roles in the throwaway database, applies migrations in order with `ON_ERROR_STOP`, then runs `scripts/postgres-migration-smoke.sql`.
- The SQL smoke test exercises valid Qur’an source metadata, rejection of unapproved source URLs and unexpected message fields, cross-user saved-conversation RLS isolation, raw-IP rate-limit rejection, and repeated atomic rate-limit increments. Fixture writes are rolled back.
- Added `npm run test:migrations:postgres` and seven dependency-free checks that keep the workflow/harness wired up.
- Local verification: offline suite PASS — 306/306 assertions across 17 suites; syntax scan PASS — 70 TS/TSX files; secret-hygiene scan PASS; CI/PostgreSQL harness source checks PASS — 7/7; `bash -n scripts/test-postgres-migrations.sh` PASS.
- Important limitation: this runtime has no `psql`, PostgreSQL server, Docker, Deno, or Supabase CLI. npm registry downloads fail with `EAI_AGAIN`; `npm ci` also ended with npm's `Exit handler never called!` error after registry fetch failures. Therefore the SQL integration test, full Vitest suite, project typecheck and production build have **not** executed here. A first green CI run is required before calling migrations or the complete application verified. The harness must only target an empty disposable database, never a hosted or data-bearing database.


## Age-aware Deen content continuation — 24 October 2026

- Added signup age entry with six product-defined groups and validation. Only the category is saved; exact age/date of birth is not persisted. Under-13 sign-up asks for a parent/guardian permission acknowledgement, which is not verified consent and must not be treated as a child-safety solution.
- Added profile migration `20261024190000_add_age_category_to_profiles.sql` (unapplied), category loading/fallback from Auth metadata, and age-category presentation context to the chat Edge Function.
- Added Qur’an verse and hadith of the day cards with references, paraphrased meanings, explanations, linked source context, and tailored reflections for all six age groups. Content rotates by local calendar day.
- Added 17 dependency-free checks. Latest full offline result: 328/328 across 18 suites. Syntax scan: 73 files, zero syntax diagnostics. Secret-hygiene heuristic passed. Full Vitest/typecheck/build remain blocked by missing dependencies; no database, deployment or live service was changed.

## Daily Deen daylight-saving correction — 24 October 2026

- Corrected the Qur’an/hadith-of-the-day rotation to calculate day-of-year from UTC timestamps built from the user's local calendar date components. This preserves the local date while avoiding 23/25-hour elapsed-day errors around daylight-saving transitions.
- Added explicit Europe/London regression checks for the 2026 spring and autumn DST transitions, and clarified the same-day stability check.
- Updated the offline suite expectation for the age/daily-Deen suite from 18 to 20 checks. `npm run verify:offline` passes 330/330 assertions across 18 suites; syntax scan passes for 73 TypeScript/TSX files; heuristic secret scan passes.
- Full Vitest/typecheck/build, PostgreSQL execution, live Supabase tests and scholarly review remain outstanding.

### Main release-gate continuation — 24 October 2026

- **Dependency restoration attempted again:** `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000` failed. The npm log records registry requests failing with `EAI_AGAIN` and npm ending with `Exit handler never called!`; the local npm cache has no cached package payloads. No clean install was achieved.
- **Full Vitest:** BLOCKED — `npm test` reports `vitest: not found`.
- **Full typecheck/build:** BLOCKED — `npm run typecheck` and `npm run build` fail on missing React, React DOM, Babel, Chai and other type definitions from the incomplete dependency tree. Do not treat these as passing checks.
- **Disposable PostgreSQL harness guardrails:** PASS — tested that the runner exits with code 2 before connecting when the explicit opt-in is absent, and also refuses `PGDATABASE=production`.
- **Actual migration/RLS execution:** NOT RUN — `psql`, Docker and Supabase CLI are absent from this runtime. The GitHub Actions workflow has not been run from this workspace.
- **Latest source checks:** `npm run verify:offline` PASS — 330/330 assertions across 18 suites; `npm run syntax:scan` PASS — 73 TypeScript/TSX files with zero syntax diagnostics; `npm run scan:secrets` PASS — heuristic scan only; age/daily-Deen smoke PASS — 20/20; rate-limit privacy smoke PASS — 11/11; saved-conversation DB-hardening source smoke PASS — 12/12.
- **Scope reminder:** these source/mocked checks do not prove the app builds, the SQL executes, live provider/API access works, or browser/auth flows are correct. No hosted service, database, secret or deployment was changed.
- **Next required action:** run `npm ci`, Vitest, typecheck and build in a network-enabled environment, then execute migrations/RLS tests only against a fresh disposable PostgreSQL/Supabase test database and require a green CI run before release.


### 24 October 2026 — response privacy headers

- Added `Cache-Control: no-store, max-age=0`, `Pragma: no-cache`, `X-Content-Type-Options: nosniff`, and explicit UTF-8 JSON content type to shared chat response headers.
- Restricted advertised CORS methods to `POST, OPTIONS`, matching the handler's supported methods.
- Added `scripts/smoke-response-security-headers.mjs` and integrated four assertions into `npm run verify:offline`.
- Verification: offline suite 334/334 across 19 suites; syntax scan 73 TypeScript/TSX files with zero syntax diagnostics; heuristic secret scan passed. Deployed behaviour remains unverified.

## Qur'an lookup redirect hardening — 24 October 2026

- Added `redirect: "error"` to browser and Edge Function Qur'an fetches, preventing automatic following of unexpected HTTP redirects.
- An explicit verse reference now fails closed with HTTP 424 if retrieval fails; the frontend shows an honest retry message rather than asking the model to reconstruct the verse from memory.
- Added Vitest regression cases for redirect options and the user-facing failure message, plus dependency-free source assertions.
- Added a feature preview document with before/after interaction examples and the reason for the change.
- Offline suite: 336/336 assertions across 19 suites; syntax scan: 73 TS/TSX files with zero syntax diagnostics; heuristic secret scan passed.
- Limitation: Vitest is unavailable (`vitest: not found`), and live API/deployed Edge Function behaviour has not been tested.


## 24 October 2026 — profile row-level security test coverage

- Extended `scripts/postgres-migration-smoke.sql` to test profile RLS directly as authenticated User A: only one profile is visible and an attempted update to User B's profile affects zero rows.
- Extended `scripts/smoke-postgres-migration-harness.mjs` with regression checks for those assertions.
- Added `docs/FEATURE-PREVIEW-PROFILE-RLS-ISOLATION.md` with before/after behaviour and honest execution limits.
- Offline verification passes 337/337 assertions; syntax scan passes for 73 TS/TSX files; heuristic secret scan passes. The PostgreSQL SQL has not run in this environment.

### Latest verification refresh — 24 October 2026 (rate-limit request-order checks)

- `npm run verify:offline`: **339/339 assertions across 19 suites — PASS**. This includes the two new rate-limit sequencing assertions.
- `npm run syntax:scan`: **73 TypeScript/TSX files, zero syntax diagnostics — PASS**.
- `npm run scan:secrets`: **PASS** (heuristic scan only).
- `node --experimental-strip-types scripts/smoke-rate-limit-privacy.mjs`: **13/13 — PASS**.
- Full Vitest/typecheck/build and PostgreSQL execution remain blocked by missing/incomplete dependencies and unavailable PostgreSQL tooling. No live Supabase, gateway, provider or production checks were performed; no deployment or hosted configuration changed.

## 24 October 2026 — PostgreSQL runner loopback-only guard
- **Why:** the prior explicit opt-in and test-database-name check did not prevent a remote host from being selected accidentally.
- **Before:** remote `PGHOST` values could pass the shell guard if the opt-in and database name looked test-like.
- **Implementation:** runner allows only loopback hostnames/IPs and exits before `psql` for anything else; added two runtime regression checks.
- **After:** remote hosts and a production-named database are rejected before database setup. Preview: `docs/FEATURE-PREVIEW-POSTGRES-LOCAL-ONLY-GUARD.md`.
- **Checks:** PostgreSQL harness 13/13; offline suite 341/341 across 19 suites. Live PostgreSQL migrations still not run.


### 24 October 2026 — PWA foundation and full 20-item roadmap
- Added `public/manifest.webmanifest`, a custom SVG app mark, production-only service-worker registration, and `public/sw.js` for static app-shell caching and offline navigation fallback.
- Security boundary: service worker ignores non-GET, cross-origin, auth, REST, API and Supabase Function requests; it does not cache user-specific chat/account responses.
- Removed generic Bolt placeholder social preview image metadata from `index.html`.
- Added 15 dependency-free PWA/cache-boundary regression assertions.
- Added `docs/ZAKARIA-APP-20-POINT-ROADMAP.md` with readiness states and implementation gates for all 20 checklist items. Live timetable, audio, Janazah alerts, donations and other official integrations remain unimplemented pending verified sources, permissions and administrators.
- Verification: offline suite **356/356 across 20 suites**, syntax scan **73 files / zero syntax diagnostics**, secret-hygiene heuristic passed, PWA smoke **15/15**.
- Still outstanding: dependency-backed build, real-browser PWA/offline test, live integrations and PostgreSQL CI. No deployment or hosted service changed.

## 24 October 2026 — conservative honorific formatting and 15-feature extension
- **Why:** provide respectful assistant prose formatting while preserving quoted religious text, user content and retrieval provenance.
- **Before:** assistant content rendered without a display-only honorific helper.
- **After:** standalone `Allah` and `Prophet Muhammad` in assistant prose receive conservative honorifics unless an accepted form already follows. The helper is idempotent and skips quoted text, Markdown blockquotes, URLs, inline/fenced code, user messages, error content and separate source panels.
- **Preview:** `docs/FEATURE-PREVIEW-HONORIFIC-FORMATTING.md`.
- **Roadmap:** added `docs/ZAKARIA-APP-15-POINT-EXTENSION.md`, covering features 21–35 plus proposed logical database entities, data-flow constraints and release order. Design-only items are not represented as implemented.
- **Checks:** honorific smoke 15/15; dependency-free suite 371/371 across 21 suites; syntax scan 74 TypeScript/TSX files with zero syntax diagnostics; heuristic secret scan passed.
- **Release blockers:** full build/dependency-backed tests, browser/PWA validation, live provider integration, PostgreSQL/Supabase execution and all required mosque, scholarly, privacy, child-safety, legal and payment approvals remain outstanding. No deployment, hosted configuration or live database was changed.
