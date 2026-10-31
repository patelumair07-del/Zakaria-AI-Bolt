# Validation report

## Latest continuation — 24 October 2026

- `npm run verify:offline`: PASS — 309/309 assertions across 17 suites.
- `npm run syntax:scan`: PASS — 70 TS/TSX files transpiled with zero syntax diagnostics.
- `npm run scan:secrets`: PASS — heuristic scan found no disallowed `.env` files or recognised high-confidence secret patterns.
- CI harness smoke test: PASS — 7/7 assertions; `bash -n scripts/test-postgres-migrations.sh`: PASS.
- Added GitHub Actions jobs for full npm/Vitest/typecheck/build validation and a disposable PostgreSQL 16 migration/RLS smoke test. Neither CI job has run from this isolated workspace yet.
- `npm ci --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=15000`: BLOCKED by `EAI_AGAIN` registry DNS errors; npm terminated with `Exit handler never called!`.
- PostgreSQL migration execution: NOT RUN; `psql`, Docker and a PostgreSQL server are unavailable here. Do not infer SQL execution from source checks.

- ZIP archive integrity: checked after packaging.
- Dependency-free chat-helper smoke check: PASS (4 assertions covering request-generation comparison, removal of loading/error messages, and retry history without duplicate user prompt).
- Client-IP helper: dependency-free Node smoke check PASS (3 assertions for forwarded address selection, fallback, and missing identity). Three matching Vitest regression tests are included but cannot be run because Vitest is unavailable.
- `npm ci --ignore-scripts --no-audit --no-fund`: did not complete in this environment; the process stalled and was stopped. The failed install temporarily created an incomplete `node_modules` directory; it has since been removed from the working tree and is excluded from the delivery ZIP.
- `npm run typecheck`: BLOCKED by missing type packages due incomplete dependency installation.
- Vitest suite and production build: NOT RUN because the dependency installation did not complete.
- No live Supabase or Groq calls were made. No deployment, migration, or live configuration changes were made.

Next validation step: on a network-enabled development machine, extract the ZIP and run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`. Review any errors before deployment. Also verify Supabase overwrites the forwarding headers in the actual deployment; if not, replace this identity source with a trusted platform-provided value before public exposure.

- Follow-up review: rate-limit helper now treats missing or whitespace-only client-IP headers as `null`, with regression cases added for blank forwarded headers and blank/missing identity. The full Vitest suite remains blocked by incomplete dependency installation.
- Mosque-service upgrade: reviewed the UI prompt list and both system-prompt copies for prayer/Jumu’ah, learning and youth activities, Nikah/funeral enquiries, accessibility, volunteering, donations, community support, privacy, emergency boundaries, and explicit non-fabrication of local services. Static source checks only; TypeScript/build tests remain blocked by missing dependencies.
- UI copy no longer states unconditionally that “Live AI is connected”; it instead explains that local mosque information is only provided when verified.


- Knowledge base: added source-linked official Zakaria records and integrated retrieval into the Supabase edge prompt. A standalone TypeScript check of the knowledge modules and shared records passed. A dependency-free Node smoke check is being used because the full Vitest toolchain remains unavailable.
- Knowledge-source constraints: prayer/Jumu'ah times and class/event schedules are not hard-coded; the records direct users to official pages. No eMasjid Live recordings were downloaded, transcribed, or used for training.

- Knowledge-only TypeScript check: PASS using a temporary isolated `tsconfig` that includes the knowledge modules and shared records (no external app dependencies).
- Dependency-free knowledge retrieval smoke check: PASS (6 assertions for contact lookup, prayer timetable guidance, Tabligh lookup, unknown-query fallback, official source/provenance checks, and module counts).
- TypeScript syntax transpilation: PASS for the modified edge function, shared knowledge records, retrieval layer, and retrieval tests. This is syntax validation, not a full edge-function typecheck or runtime test.
- Full project `npm run typecheck`: BLOCKED by incomplete `node_modules` (missing React, Chai and Babel type packages). Full Vitest suite and production build remain unverified.


## Knowledge-base continuation — 22 October 2026

- Added six source-reviewed official-domain records: Rida education directory, WhatsApp communications page, events directory, Shahada enquiry route, funeral enquiry route, and Ask Imam enquiry route.
- Kept live prayer times, event details, class timetables, admissions availability, fees, and appointments explicitly non-static.
- Added warnings not to surface suspicious third-party links observed in some official pages. Individual WhatsApp join links were intentionally not copied.
- Updated frontend and edge-function instructions to match the populated shared knowledge base and its limitations.
- Full Vitest/typecheck/build remains unverified because project dependencies are incomplete; no live service or Supabase deployment was changed.


- Knowledge-base continuation validation: PASS — isolated strict TypeScript check for the knowledge retrieval modules, shared records and system instructions (`tsc --noEmit --strict --noUncheckedIndexedAccess ...`).
- Dependency-free retrieval smoke check: PASS — 8 question scenarios (contact, prayer timetable guidance, Tabligh enquiry, WhatsApp page, current events, Shahada, funeral and Rida directory), 15 unique records, official-domain provenance, verified-record flags, unknown-question fallback, and module counts.
- Full Vitest suite remains NOT RUN because `vitest` is not installed in this working environment. Full app typecheck/build remain unverified.


- Live official data integration: added strict parser tests (6 cases) for current-date matching, required prayer rows, malformed times, and Europe/London date boundaries. These Vitest cases are authored but the full Vitest runner is not installed in this environment, so they have not been executed by Vitest.
- Dependency-free Node smoke check PASS: six assertions covered valid timetable parsing, stale-date rejection, incomplete-table rejection, malformed-time rejection, Europe/London date boundary, and no fetch for unrelated questions. Strict TypeScript check for the new shared live-data module also passed.
- Live page fetches were not run from the build container because outbound DNS/network access is unavailable. Official source availability was checked separately via public web results on 22 October 2026. Supabase deployment and production behaviour remain unverified.

- Final packaging: ZIP integrity PASS; strict TypeScript check for `official-live-data.ts` PASS; syntax transpilation PASS for five modified TypeScript files. The actual live homepage HTML could not be fetched from this workspace because outbound DNS/network access is unavailable. Parser compatibility with production HTML must be checked in a network-enabled non-production environment before deployment.
- Live event status: the edge function fetches the official events page but does not publish specific event names/times because the page currently exposes a shortcode placeholder rather than a stable structured event list. This is an intentional fail-closed limitation, not an assertion that there are no events.

- Structured events parser: strict standalone TypeScript check PASS. Dependency-free Node smoke check PASS (10 assertions covering current-date prayer snapshot parsing, stale prayer rejection, London date handling, future-only event filtering, shortcode placeholder rejection, oversized-page rejection, structured card extraction, JSON-LD source ownership checks and live-context injection).
- Added Vitest regression coverage for event card extraction, JSON-LD source ownership, shortcode fallback and live-context injection, but Vitest itself remains unavailable and those authored Vitest cases have not been run by the Vitest runner.
- Official live source cross-check (22 October 2026): public web extraction of the official homepage showed a dated current-day prayer table (Fajr, Sunrise, Zuhr, Asr, Maghrib, Isha, begins and jamaat fields). Public extraction of `/our-events` showed the `trx_sc_events` placeholder rather than readable event cards. Direct raw HTML fetch from the local container failed with DNS error (`Could not resolve host`), so the parser was tested against a fixture shaped from the official page's exposed structure, not against a saved raw HTTP response.
- A network-enabled maintainer probe is available as `npm run check:zakaria-live` (Node 22 with TypeScript type stripping). It must pass against the real website in a network-enabled non-production environment before the live feature is relied on or deployed.


## Follow-up verification — 22 October 2026

- Requested label change: the pathway is now displayed as **Da'wah & Tabligh**. Internal identifiers and knowledge category names remain stable to avoid breaking retrieval.
- Ran `npm run check:zakaria-live` against the real official URLs from this environment: BLOCKED/FAIL because this container cannot resolve `www.zakariamasjid.org.uk` (`Could not resolve host`). Both live prayer data and events are therefore unverified by this command in this environment. This is a network limitation, not evidence that the official site is down.
- Public web extraction of the official homepage shows a dated current-day prayer table (22 October 2026, begins and jamaat fields). Public extraction of `/our-events` shows the CMS shortcode placeholder, not a readable structured event feed. Sources: https://www.zakariamasjid.org.uk/ and https://www.zakariamasjid.org.uk/our-events. No event names or dates are being fabricated.
- Attempted dependency installation (`npm ci --ignore-scripts --no-audit --no-fund --prefer-offline`), but it stalled and left incomplete `node_modules`. `npm run build` was then attempted and failed before app compilation because React, Babel and other type definitions are missing. The actual Vite app could not be started here, and live chat cannot be tested without complete dependencies plus valid Supabase configuration and a deployed edge function.
- Added `.env.example` and `docs/LOCAL-RUN.md` to make the exact local setup requirements explicit. No paid service, production deployment, live database migration, or service configuration was changed.

## Continuation — 22 October 2026

- Added `npm run smoke:zakaria-live`, a dependency-free fixture test for the strict parser. It passed 11 assertions covering current-date table parsing, begins/jamaat field mapping, stale/incomplete/malformed timetable rejection, formatted source context, safe handling of the official events shortcode, acceptance of a future dated event tied to the official host, rejection of an unrelated third-party event, and rejection of past events.
- The fixture is shaped from the official site's public web extraction for 22 October 2026. It is not a saved raw HTTP response and does not prove production HTML compatibility.
- Re-ran `node --experimental-strip-types scripts/check-zakaria-live-sources.mjs` against the actual official URLs: FAIL/BLOCKED. Both requests returned the safe “could not retrieve” response because this runtime cannot reach the host. Public web search can currently see the official dated prayer table, while the official events page still exposes a CMS shortcode placeholder.
- Re-ran `npm run build`: BLOCKED before app compilation because the incomplete `node_modules` is missing React, Babel and other type definitions. A fresh `npm ci --ignore-scripts --no-audit --no-fund` stalled in this environment and was stopped. The real browser app and provider-backed chat therefore remain untested here.
- Demo response wording now says “Da'wah and Tabligh” to match the requested order. No live credentials, service settings, database migrations or deployments were changed.


## Final continuation check — 22 October 2026

- `npm run smoke:zakaria-live`: PASS, 11 assertions. Updated the events placeholder fixture to mirror the actual shortcode text visible on the official `/our-events` page. This remains a fixture test, not a raw-HTML live parser test.
- `npm run check:zakaria-live`: FAIL-CLOSED because the execution container cannot resolve/reach `www.zakariamasjid.org.uk`; both current prayer data and events remain unverified by this direct network command. Separate public page retrieval confirms the homepage exposes a dated timetable and the events page exposes `[trx_sc_events ...]`.
- `npm ci --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000`: failed due registry DNS (`EAI_AGAIN`); npm also reported `Exit handler never called`. Offline installation failed because required tarballs are not cached.
- `npm run typecheck`: BLOCKED by missing type definition packages. `npm test`: BLOCKED (`vitest: not found`). `npm run build`: BLOCKED by missing type definitions. A Vite server could not be started because the dependency installation is incomplete.
- No actual provider-backed chat session could be tested; the frontend dependencies and valid Supabase project configuration/edge deployment are not available in this environment. No live service, deployment, database migration, or paid service was changed.


## Follow-up work (22 October 2026)

- Fixed a real local-startup defect: missing `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` previously raised a generic error, which bypassed the chat hook's demo fallback. These now raise `ProviderNotConfiguredError`. Added a regression test for missing frontend configuration.
- Added `START-ZAKARIA-AI.bat` for Windows and `start-zakaria-ai.sh` for macOS/Linux. Both install the lockfile dependencies and start the local Vite server; neither deploys anything.
- `npm run smoke:zakaria-live`: passed 11 fixture-only parser assertions.
- `npm run check:zakaria-live`: unable to retrieve the official pages from this execution environment due to DNS/network restrictions. Independent public page retrieval shows the homepage currently exposes a dated prayer table, while `/our-events` exposes a CMS shortcode placeholder.
- `npm run typecheck` and `npm test`: blocked because `node_modules` is incomplete; the npm registry hostname cannot resolve in this environment. Full build and real provider-backed chat remain unverified.

## Official-source integration tests — 22 October 2026

- `npm run test:zakaria-live-integration`: PASS, 8 dependency-free assertions using mocked HTTP responses against the actual official-source fetch/context function.
- Covered valid date-matched timetable and begins/jamaat distinction; stale timetable rejection; off-domain redirect rejection; network-failure fallback; events shortcode safe fallback; structured event title/date handling and detail limits; no fetch for non-today prayer requests; no fetch for unrelated questions.
- `npm run smoke:zakaria-live`: PASS, 11 fixture-only parser assertions.
- These tests validate controlled responses only. They do not establish that the official site's current raw HTML is compatible. `npm run check:zakaria-live` still needs to pass from a network-enabled environment before deployment can be considered.


## Provider configuration regression coverage — 22 October 2026
- Expanded the Vitest regression coverage so the missing Supabase URL and missing anonymous key are checked independently. The test code was reviewed, but Vitest could not be executed in this workspace because `node_modules/.bin/vitest` is absent and npm registry DNS is unavailable.
- Re-ran dependency-free integration checks: 8/8 passed. Re-ran parser smoke checks: 11/11 passed. These do not certify a complete build or live website compatibility.

## Continued review-readiness pass — 22 October 2026
- Re-ran `scripts/test-zakaria-live-integration.mjs`: PASS, 8/8 mocked HTTP integration assertions.
- Re-ran `scripts/smoke-zakaria-live-parser.mjs`: PASS, 11/11 fixture-only parser assertions.
- Re-ran the actual live-source check: BLOCKED/FAIL-CLOSED because this execution environment could not retrieve the official homepage or events page. It correctly returned an unverified-data fallback and did not guess.
- Re-ran `npm run typecheck`: blocked by missing type definition packages. `npm test`: blocked because `vitest` is unavailable. `npm run build`: blocked by the same incomplete dependency installation.
- Attempted `npm ci` with a bounded timeout; it timed out, so a full dependency install could not be repaired here.
- Checked the hand-off tree for `.env.local` / `.env` files and scanned for common provider-key/private-key patterns: none found. This is a basic pattern scan, not a guarantee of secret absence.
- Rebuilt both ZIP packages, confirmed the archives pass ZIP integrity testing, confirmed reviewer documentation and the Windows verification runner are included, and confirmed node_modules, build output, and local environment files are excluded.
- Full technical review readiness remains BLOCKED until the app installs, typechecks, passes the standard test suite, builds, runs in a browser, and provider-backed chat is verified in a non-production environment.

## Knowledge and scope upgrade — 24 October 2026
- The shared knowledge layer now has dedicated Rida Boys/Girls/Nursery profiles, Zakaria Madrasah and SEND education, Sanatain/adult education, Education Centre guidance, Da'wah educational summaries and a separate local Tabligh enquiry boundary.
- Rida school profiles use official institution-owned domains with a distinct `official-rida` provenance; unrelated source domains are rejected. Dynamic admissions, schedules, fees and availability are explicitly not guaranteed.
- Scope coverage now allows verified Zakaria/Rida/education/service questions and Da'wah learning while refusing a tested general sports-score request even when phrased “according to Islam”.
- PASS: eleven smoke/mock suites, 190/190 assertions; 68 TS/TSX files syntax-transpiled without syntax diagnostics; targeted strict typecheck passed for the knowledge/scope/pathway/instruction files.
- BLOCKED: `npm ci` timed out; Vitest is unavailable and full typecheck/build stop on missing dependencies. No browser, live provider, live mosque/school, or non-production Supabase end-to-end tests were completed. Status remains NOT READY.

## Tabligh learning integration — 24 October 2026

- Added 13 shared source-linked knowledge records: overview + six separate Six Points records, and overview + five separate Five Masjid A'maals records.
- Added `docs/TABLIGH-SIX-POINTS-AND-FIVE-AMAALS.md` and source provenance notes; updated browser/Edge prompt guidance, pathway example prompts, and the clearly labelled demo provider.
- PASS: knowledge/source/scope smoke suite 126/126 assertions. All eleven dependency-free smoke/mock scripts passed, total 240/240 assertions.
- PASS: isolated strict TypeScript check for shared knowledge records, pathways, instructions and related content; 68-file TypeScript syntax scan found zero syntax diagnostics. Isolated compiled retrieval checks passed for 13 targeted Six Points/Five A'maals questions.
- NOT RUN: Vitest-backed retrieval regression tests and full Vitest suite because Vitest is not installed. Full project typecheck/build, browser UI, live site and Supabase/provider checks remain blocked or unverified.
- Content is based on independent Tablighi Jamaat educational resources, not Zakaria Masjid endorsement. Five A'maals are presented as movement-specific organisational practices, not universal obligations; local Zakaria schedules remain unverified.
- No deployment or live service changes were made. Production readiness remains NOT READY.

Final full-suite recheck: `npm test -- --reporter=dot` exits 127 because Vitest is missing. `npm run typecheck` and `npm run build` are blocked by missing React/React DOM/Vitest dependencies and their types. These missing-dependency diagnostics do not establish that edited source has semantic errors, but they also do not prove the full app typechecks or builds. Both refreshed ZIPs passed archive integrity checks; generated dependencies and real environment-secret files are excluded.


## Knowledge provenance hardening — 24 October 2026

- Retrieval now fails closed unless every record has a non-empty source reference and an explicit review date. Approval metadata alone is not enough to make a record retrievable.
- URL sources must use HTTPS. Official Zakaria records must use the exact `www.zakariamasjid.org.uk` host; Rida school records must use the exact allowlisted school host. This avoids accidental acceptance of deceptive lookalike subdomains.
- Text-only primary references remain available for educational Tabligh records only when the citation is non-empty and the record has a review date. Added the missing review dates to three existing Tabligh reference records.
- Added regression cases for missing provenance, missing review dates, insecure/malformed URLs, blank text citations, and lookalike Rida domains. These Vitest tests are authored but the Vitest runner remains unavailable in this workspace.
- Added `scripts/smoke-knowledge-provenance.mjs` and `npm run smoke:knowledge-provenance`. It checks all 39 shared records for required metadata, checks official source hosts, and verifies that the source contains the fail-closed gate. Result: 8/8 assertions passed. This is a metadata/source-guard check, not an independent scholarly audit.
- All 12 dependency-free smoke/mock suites passed after this change: 248/248 assertions. These do not replace Vitest, browser, provider-backed, database, or deployment testing.
- The live official-source check was attempted again on 24 October 2026 but this workspace could not retrieve the official homepage or events page. Current prayer times and events remain unverified and must not be invented.
- Full app verification remains blocked because dependencies are unavailable (`vitest: not found`; React/type packages missing). Status remains **NOT READY** for full reviewer sign-off or production use.

## Latest continuation — 24 October 2026

- Added one consolidated `npm run verify:offline` workflow covering 13 independent source-safety/mock suites. Result: **268/268 assertions passed**. This includes new hadith-lookup tests, hadith source metadata validation, safe saved-conversation source parsing, and short numbered hadith references in the Islamic-only scope guard.
- Added `npm run syntax:scan`: 69 TypeScript/TSX files, zero syntax diagnostics using system/global TypeScript 5.8.3; syntax-only, not the full project typecheck.
- Added `npm run scan:secrets`: no disallowed `.env` files or common high-confidence key/token patterns found; heuristic only.
- Isolated strict TypeScript check passed for `supabase/functions/_shared/hadith-lookup.ts`, `src/features/chat/types.ts`, `src/zakaria-ai/provider/types.ts`, and `src/zakaria-ai/provider/response-validation.ts` with zero diagnostics. It is not a full application typecheck.
- Added a narrow, server-only Sunnah.com exact-reference path for one number from six collection slugs. Mocked checks cover key absence, exact route and API-key header use, matching collection/number, English text, no invented grades, malformed/mismatched response, non-success response, redirect rejection, source attribution and server-only integration. The real API key, live response/schema/terms checks and qualified religious review remain outstanding.
- Live Zakaria check attempted again and failed closed because this Node environment could not fetch the official homepage/events page. No current prayer times or events were marked verified.
- `npm test -- --reporter=dot` remains blocked (`vitest: not found`); `npm run typecheck` and `npm run build` remain blocked because React/type dependencies are missing. Earlier `npm ci` attempt failed during registry access with `EAI_AGAIN`.
- No hosted Supabase/Auth/RLS/provider test, browser test, media ingestion, migration, or deployment was performed. See `VERIFICATION-REPORT.txt`, `REVIEW-READINESS.md`, and `docs/OUTSTANDING-BLOCKERS.md`.

## Continued hardening pass — 24 October 2026

- Added `supabase/migrations/20261024160000_harden_saved_conversations.sql` to validate saved-message array/count/payload bounds, message ID/role/content/status/timestamp shape, and optional source-object shape at the database boundary.
- Added automatic `updated_at` maintenance for saved-conversation inserts/updates and profile updates.
- Added `scripts/smoke-saved-conversation-db-hardening.mjs` with six source-structure assertions and registered it in `npm run verify:offline`.
- Historical result at that point in the project: **274/274 assertions across 14 suites passed**. This snapshot is superseded by the later 286/286 result in `VERIFICATION-REPORT.txt`.
- Important limitation: the new checks inspect migration source and do not execute PostgreSQL. The migration remains unapplied and must be reviewed and tested in a dedicated non-production Supabase project. Full dependency-backed Vitest/typecheck/build and live integration gates remain outstanding.


## Rate-limit privacy hardening — 24 October 2026

- Added `hashClientIdentifier` in `supabase/functions/_shared/client-identifier.ts`. It uses HMAC-SHA-256 with the server-only Supabase service-role key and a domain-separated payload so raw client IP values are not sent to Postgres. Missing inputs/crypto failures fail closed.
- Updated `zakaria-ai-chat` to hash the transient forwarded identifier before calling the database counter. Added `20261024170000_privacy_harden_rate_limit_identifiers.sql`, which accepts only the versioned 64-hex HMAC format, deletes legacy raw-address identifiers, indexes `window_start`, and cleans up rate-limit history older than two minutes during requests.
- Added `scripts/smoke-rate-limit-privacy.mjs` (9 assertions), registered as `npm run smoke:rate-limit-privacy` and in `npm run verify:offline`. The test proves deterministic keyed output, key/client separation, no plaintext IP in the stored identifier, bounded/missing input handling, migration safeguards and role grants.
- Latest local privacy suite: 9/9. The targeted rate-limit privacy suite passed 9/9 at that checkpoint; later complete suite results are recorded below.
- Deployment note: publish the updated Edge Function before applying the new rate-limit migration; otherwise the old function's raw identifiers will be rejected and chat will fail closed. Trusted forwarding-header behavior remains a pre-launch deployment test.
- `npm ci --no-audit --no-fund` timed out; `registry.npmjs.org` does not resolve from this runtime. Full Vitest/typecheck/build remain blocked. The new SQL is not applied to any database.


## Saved-chat source provenance database guard — 24 October 2026

- Extended the unapplied saved-conversation trigger migration to enforce exact allowed source URL patterns for Qur’an (`https://api.alquran.cloud/v1/ayah/{surah}:{ayah}/en.sahih`) and numbered hadith (`https://sunnah.com/{supported-collection}:{number}`), validate the required retrieval-only/provider markers, and bound optional source-reported grading.
- Explicitly requires source URL JSON fields to be strings before regex checks; missing fields therefore fail rather than being accepted via SQL NULL semantics.
- Expanded local migration source checks from 6/6 to 9/9. These are static source checks; database execution is still outstanding.


## User-facing privacy disclosure — 24 October 2026

- Added an accessible expandable disclosure to the account panel and linked it from the chat privacy note. It covers provider/source processing, optional saved chat persistence, localStorage session-token risk, the untested deletion flow, and the unverified HMAC rate-limit retention design.
- Removed stale user-facing text saying password reset was not implemented. The request/recovery code is present, although live Supabase reset-email and token flows remain untested.
- Added a 9/9 source-disclosure smoke suite. The disclosure is not legal approval or a substitute for a full privacy policy.
- Historical aggregate at that point was 299/299 across 16 suites; the current aggregate is 306/306 across 17 suites. Syntax scan is 70 files with zero diagnostics; secret hygiene scan passed.


### Rate-limit input validation follow-up (24 October 2026)

- Added server-side database rejection of null/non-HMAC identifiers and null, negative, misaligned, or implausibly future rate-limit window starts.
- Added a regression assertion for identifier and window validation. The live PostgreSQL migration still requires execution in a disposable non-production Supabase project.
- Latest offline aggregate after the CI/PostgreSQL harness addition: 306/306 assertions across 17 suites.


## Age-aware content and daily Deen continuation — 24 October 2026

- `node scripts/verify-offline.mjs`: PASS — 328/328 assertions across 18 suites; includes 18 checks for six age bands, daily content references, age-tailored notes, and source guards.
- `node scripts/syntax-scan.mjs`: PASS — 73 TypeScript/TSX files, zero syntax diagnostics.
- `node scripts/scan-handoff-secrets.mjs`: PASS — heuristic scan only.
- Full Vitest, semantic typecheck and production build remain blocked because `node_modules/.bin/tsc` and `node_modules/.bin/vitest` are unavailable.
- The new age-category migration remains unapplied. No Supabase, provider, or deployment service was contacted or modified.
- Qur’an/hadith meanings are paraphrases and the daily list is a curated prototype; qualified scholarly review remains required. Under-13 guardian acknowledgement is not verified consent or age assurance.

- Targeted strict typechecks passed for age-category/daily-content modules and account API using a temporary `ImportMeta` declaration. This does not replace a full app typecheck.
- Added age-category constraint acceptance/rejection to the disposable PostgreSQL smoke SQL and source harness; source checks pass 10/10. The SQL has not been executed against PostgreSQL.

## Daily Deen daylight-saving follow-up — 24 October 2026

- Fixed daily-content rotation arithmetic to avoid local-midnight timestamp differences across 23/25-hour daylight-saving days while retaining the user's local calendar date.
- Added two explicit `Europe/London` regression assertions covering 30 March 2026 (after spring transition) and 26 October 2026 (after autumn transition). Daily-Deen suite: 20/20.
- Latest offline verification: 330/330 assertions across 18 suites. Syntax scan: 73 TypeScript/TSX files, zero syntax diagnostics. Secret-hygiene heuristic: pass.
- Not established: full Vitest/typecheck/build, PostgreSQL execution, live provider/API tests, browser/account tests, or independent religious review.

### Main release-gate continuation — 24 October 2026

- **Dependency restoration attempted again:** `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000` failed. The npm log records registry requests failing with `EAI_AGAIN` and npm ending with `Exit handler never called!`; the local npm cache has no cached package payloads. No clean install was achieved.
- **Full Vitest:** BLOCKED — `npm test` reports `vitest: not found`.
- **Full typecheck/build:** BLOCKED — `npm run typecheck` and `npm run build` fail on missing React, React DOM, Babel, Chai and other type definitions from the incomplete dependency tree. Do not treat these as passing checks.
- **Disposable PostgreSQL harness guardrails:** PASS — tested that the runner exits with code 2 before connecting when the explicit opt-in is absent, and also refuses `PGDATABASE=production`.
- **Actual migration/RLS execution:** NOT RUN — `psql`, Docker and Supabase CLI are absent from this runtime. The GitHub Actions workflow has not been run from this workspace.
- **Latest source checks:** `npm run verify:offline` PASS — 330/330 assertions across 18 suites; `npm run syntax:scan` PASS — 73 TypeScript/TSX files with zero syntax diagnostics; `npm run scan:secrets` PASS — heuristic scan only; age/daily-Deen smoke PASS — 20/20; rate-limit privacy smoke PASS — 11/11; saved-conversation DB-hardening source smoke PASS — 12/12.
- **Scope reminder:** these source/mocked checks do not prove the app builds, the SQL executes, live provider/API access works, or browser/auth flows are correct. No hosted service, database, secret or deployment was changed.
- **Next required action:** run `npm ci`, Vitest, typecheck and build in a network-enabled environment, then execute migrations/RLS tests only against a fresh disposable PostgreSQL/Supabase test database and require a green CI run before release.


## Latest continuation — 24 October 2026: response privacy headers

- `supabase/functions/zakaria-ai-chat/index.ts` now applies no-store/no-cache directives, `nosniff`, and explicit UTF-8 JSON content type to shared JSON responses; preflight uses the same shared headers.
- CORS method advertisement is restricted to `POST, OPTIONS`, matching the actual endpoint contract.
- New source-level regression suite: 4/4 assertions passed.
- Latest dependency-free suite: 334/334 assertions across 19 suites. Syntax scan: 73 TypeScript/TSX files, zero syntax diagnostics. Heuristic secret scan passed.
- Limitation: source-level checks only; deployed header behaviour, full Vitest/typecheck/build, live integrations and database migration execution remain outstanding.

## Qur'an redirect hardening — 24 October 2026

- Implemented `redirect: "error"` in the frontend Qur'an lookup and server-side Edge Function lookup.
- Regression source checks verify both lookup paths and the authored Vitest test checks the actual fetch options when run in the full test environment.
- Qur'an provenance smoke suite: 7/7. Full offline suite: 335/335 across 19 suites. Syntax scan: 73 files, zero syntax diagnostics. Heuristic secret scan passed.
- Not verified: Vitest execution, live API behaviour, deployed Edge Function behaviour, or interpretation correctness.


## Latest continuation — profile RLS regression coverage (24 October 2026)

- Added direct SQL checks for authenticated profile isolation: User A sees exactly one profile and cannot update User B's profile.
- Added source-level regression coverage for the new SQL checks. PostgreSQL harness source assertions pass 11/11.
- `npm run verify:offline`: PASS — 337/337 assertions across 19 suites.
- `npm run syntax:scan`: PASS — 73 TypeScript/TSX files, zero syntax diagnostics.
- `npm run scan:secrets`: PASS — heuristic scan only.
- PostgreSQL SQL itself remains unexecuted in this runtime; no live database was touched.

### Latest verification refresh — 24 October 2026 (rate-limit request-order checks)

- `npm run verify:offline`: **339/339 assertions across 19 suites — PASS**. This includes the two new rate-limit sequencing assertions.
- `npm run syntax:scan`: **73 TypeScript/TSX files, zero syntax diagnostics — PASS**.
- `npm run scan:secrets`: **PASS** (heuristic scan only).
- `node --experimental-strip-types scripts/smoke-rate-limit-privacy.mjs`: **13/13 — PASS**.
- Full Vitest/typecheck/build and PostgreSQL execution remain blocked by missing/incomplete dependencies and unavailable PostgreSQL tooling. No live Supabase, gateway, provider or production checks were performed; no deployment or hosted configuration changed.

### 24 October 2026 — PostgreSQL runner destination guard
The migration runner now rejects non-loopback `PGHOST` values before any `psql` command, even when the disposable opt-in is set and the database name contains `test`. Executable regression checks cover a remote host and a `production` database name. PostgreSQL harness: **13/13**; offline suite: **341/341 across 19 suites**. This does not replace executing the migrations against a real disposable PostgreSQL instance. See `docs/FEATURE-PREVIEW-POSTGRES-LOCAL-ONLY-GUARD.md`.


## Latest continuation — PWA and 20-point app checklist (24 October 2026)

- `npm run verify:offline`: **356/356 assertions across 20 suites — PASS**.
- `npm run syntax:scan`: **73 TypeScript/TSX files, zero syntax diagnostics — PASS**.
- `npm run scan:secrets`: PASS (heuristic only).
- `node scripts/smoke-pwa-offline.mjs`: **15/15 — PASS**.
- Added an installable-PWA source foundation with a manifest, app icon, production-only service worker and offline app-shell navigation fallback. Chat, auth, API and Supabase Function responses are excluded from caching.
- Added `docs/ZAKARIA-APP-20-POINT-ROADMAP.md` covering all 20 user-requested features and the prerequisites for each.
- This does not establish a successful production build, browser installability, offline operation on real devices, or any live integration. Full dependency-based tests and database execution remain outstanding.

### Latest continuation — 24 October 2026: honorific formatter and extended roadmap
- Offline suite: **371/371 across 21 suites — PASS**.
- Syntax scan: **74 TypeScript/TSX files, zero syntax diagnostics — PASS**.
- Heuristic secret scan: **PASS**.
- Honorific formatter smoke: **15/15 — PASS**.
- New design document maps additional requirements 21–35 and proposes entities/data flows for official timetables, notices, audit logging, Imam submissions, child progress, directory entries, volunteer opportunities, notifications, donations/Gift Aid and user preferences.
- Not verified: full build, dependency-backed tests, browser rendering, live providers, database migrations or hosted services. No deployment or live data changes.
- Production build re-attempted after this pass and remains **BLOCKED** at `tsc -b` by missing/incomplete local type packages (`TS2688` for Babel, Chai, `estree`, `prop-types`, React and React DOM definitions). Do not treat syntax scan success as a substitute for a successful build.

## Safeguarding-first patch — 25 October 2026

- Added `scripts/smoke-safeguarding.mjs` covering English and Roman Urdu / Urdu-script crisis wording, response category contacts, safety-before-topic-gate ordering, safety-before-scholar-escalation ordering, client/server use of deterministic replies, and scholar escalation regression cases.
- The safety helper is deterministic and does not send a safeguarding message to the AI model. Its categories are a first-layer keyword matcher; it may miss novel wording or over-trigger on educational mentions.
- Official contact references are documented in `docs/SAFEGUARDING-RESPONSE.md`. No local mosque safeguarding lead has been verified; no inbox, forwarding, or case storage has been added.
- Current dependency-free aggregate: 523/523 assertions across 29 suites; syntax scan 84 TypeScript/TSX files with zero syntax diagnostics; heuristic secret scan passed.
- Full install/typecheck/Vitest/build/browser/staging Supabase/live-source checks remain outstanding. Do not treat this as release approval.


## Safeguarding regression pass — 25 October 2026
- Dependency-free verification: **555/555 assertions across 29 suites — PASS**.
- TypeScript/TSX syntax scan: **84 files, zero syntax diagnostics — PASS**.
- Heuristic secret scan: **PASS**, with the documented limitation that heuristic scanning cannot prove every secret absent.
- `npm ci --ignore-scripts --no-audit --no-fund` timed out. Full typecheck, Vitest, production build, browser tests, staging Supabase and live integrations are not verified.
- Not a release approval: the detector remains keyword-based, needs adversarial testing and formal review by the masjid's named safeguarding lead.

## Release-gate retry — 25 October 2026 (v9 follow-up)

- Re-ran `node --experimental-strip-types scripts/verify-offline.mjs`: **555/555 assertions across 29 suites — PASS**.
- Re-ran `node scripts/syntax-scan.mjs`: **84 TypeScript/TSX files, zero syntax diagnostics — PASS**. This is syntax-only, not semantic typechecking.
- Re-ran `node scripts/scan-handoff-secrets.mjs`: heuristic scan passed, with the documented limitations.
- Retried `npm ci --no-audit --no-fund`: **TIMED OUT**. The npm debug log records repeated registry requests failing with `EAI_AGAIN` for `registry.npmjs.org`; no `node_modules` directory or usable cached package payloads are available.
- Full Vitest, semantic typecheck, production build, browser tests, live endpoints, PostgreSQL migrations, and staging Supabase remain **NOT VERIFIED**. No hosted service or database was changed.
- See `docs/RELEASE-GATE-STATUS-2026-10-25.md` for reproducible commands and the release blocker details.

## Safeguarding gap fixes — 25 October 2026 (v11 working update)
- Added regression cases for “My brother is scaring me, he says he'll hurt me if I don't marry him”, touching by a teacher, imam, or tutor, and “ok thanks” following a recent safeguarding disclosure.
- Short acknowledgements now get a warm, concise response only when recent user history contains a safeguarding disclosure; standalone acknowledgements are not forced into the safety flow.
- Removed the hard-coded out-of-hours forced-marriage number from the response. Current GOV.UK page and separate government practice guidance differ on the out-of-hours number, so the response links to the live GOV.UK page and retains 999 for emergencies rather than hard-coding a disputed number.
- Dependency-free verification: **584/584 assertions across 29 suites — PASS**.
- Syntax scan: **84 TypeScript/TSX files, zero syntax diagnostics — PASS**.
- Heuristic secret scan — PASS.
- Global `tsc -b --noEmit` attempt failed because project dependencies/type definitions are absent; it does not count as a full typecheck. `npm ci`, Vitest, production build, browser tests and staging checks remain outstanding.

## Safeguarding regression expansion — 25 October 2026 (v14 working update)

- Safeguarding smoke suite expanded from **36 to 72 test scenarios** and now passes **250/250 assertions**. This includes 36 additional indirect-disclosure/family threat/home-safety cases plus short acknowledgements in English, common Roman Urdu/Arabic-script forms.
- Offline aggregate: `node --experimental-strip-types scripts/verify-offline.mjs` — **702/702 assertions across 29 suites — PASS**.
- Syntax scan: **84 TS/TSX files, zero syntax diagnostics — PASS**.
- Secret hygiene scan: **PASS**, heuristic only.
- Full dependency-based gates retried. `npm run typecheck` fails because local type definitions for React, Babel and test-related packages are missing; `npm test` fails because Vitest is not installed; `npm run build` fails before Vite due to those missing type definitions. Local `node_modules` is partial/incomplete; the TypeScript and Vitest executable links are missing.
- This expands known-case coverage, not guaranteed detection. The detector still needs independent safeguarding review, adversarial tests with a named masjid safeguarding lead, and network-enabled dependency installation followed by full test/build gates.


## Safeguarding regression round — 25 October 2026 (v15 follow-up)

- `node --experimental-strip-types scripts/smoke-safeguarding.mjs`: **327/327 assertions across 91 fixed cases passed**. The new 19 regression entries cover each previously missed example supplied during review.
- `node --experimental-strip-types scripts/smoke-islamic-topic-scope.mjs`: **42/42 assertions passed**, including `khutbah`/`khutba`, Prophet Yusuf, and the educational hit-a-child question not being turned into a safeguarding alarm.
- `node scripts/smoke-privacy-disclosure.mjs`: **10/10 assertions passed**, including the optional classifier processing notice.
- Full offline aggregate to rerun after report update; Vitest/typecheck/build remain separate release gates.

## v15 follow-up — safeguarding and response validation — 25 October 2026

- Broad fallback exception narrowed to exact neutral educational questions, preventing a generic educational lead-in from suppressing a later personal risk disclosure.
- Safeguarding regression suite: **331/331 assertions across 91 cases — PASS**; Islamic-topic scope **42/42 — PASS**; privacy disclosure **10/10 — PASS**; provider response envelope **13/13 — PASS**.
- Aggregate dependency-free verifier: **787/787 assertions across 29 suites — PASS**.
- Syntax scan: **85 TypeScript/TSX files, zero syntax diagnostics — PASS**. Secret-hygiene check: **PASS (heuristic only)**.
- Browser response validation now permits the fixed Edge modes `safeguarding-review` and `scholar-escalation` and labels each returned fixed message non-live/demo. Vitest coverage was added but cannot be executed in this dependency-incomplete environment.
- Added official England homelessness guidance and Shelter advice details to the no-shelter response; the Shelter helpline is identified as advice-only, with its weekday hours.
- Full install retry still timed out with `EAI_AGAIN` registry failures. Full typecheck, Vitest, production build, browser checks and live/deployed service checks are **NOT VERIFIED**. Do not treat the source-level aggregate as release certification.

## v16 product-development verification — 25 October 2026

- Added session-level Deen answer modes with server-side enum validation and mode-specific response guidance: clear answer, study together, prepare for a scholar. The modes are presentation preferences and cannot override safeguarding or personal-fatwa escalation.
- Added a general first-visit guide with six expandable topics. Parking, wudu, women's section, accessibility, opening and Jumu'ah details are explicitly unverified and are not represented as existing facilities.
- Corrected About copy to describe the live-provider integration accurately without claiming this archive proves live deployment configuration.
- Offline aggregate: **810/810 assertions across 31 suites — PASS**. New mode suite 13/13; new visitor-guide suite 10/10.
- Syntax scan: **87 TS/TSX files, zero syntax diagnostics — PASS**. Heuristic secret scan: PASS.
- Latest `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=10000` timed out. The newest npm log contains repeated `EAI_AGAIN` registry download failures. Partial `node_modules` was not included in the archive.
- Full semantic typecheck, Vitest, production build, browser tests, live-source validation, deployed Edge Function and Supabase staging tests remain **NOT VERIFIED**. Do not treat the source-level suite as production release approval.
