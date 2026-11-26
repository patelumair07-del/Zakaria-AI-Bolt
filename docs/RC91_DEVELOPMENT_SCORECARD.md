# Zakaria AI — RC91 development scorecard

**Snapshot:** 26 November 2026 — RC92 follow-up  
**Source of truth:** `patelumair07-del/Zakaria-AI-Bolt`  
**Active application candidate:** PR #22, branch `fix/rc88-vite-6.4.6-security`  
**Documentation candidate:** PR #23, branch `docs/rc89-staging-security-clarity`

These percentages are planning estimates, not automated measurements or claims that the latest candidate has passed acceptance. Verification progress is reported separately from product/build progress and launch readiness. A capability counts as complete only when it is implemented, appropriately tested, and verified in the target environment. A feature that is coded but has no approved data, credentials, or deployment is not counted as launch-ready.

## Progress estimates

| Workstream | Estimate | Evidence and remaining work |
|---|---:|---|
| Core application foundation | 85% | Existing application and broad route/UI test coverage exist. Latest RC91 candidate still needs exact-commit regression verification. |
| AI chat and provider integration | 60% | Secure server-side provider path and request validation exist. Provider credentials are not configured; live AI is therefore not operational. |
| Religious safety and source grounding | 75% | Explicit Qur'an verse retrieval, citation scanning, fallback responses, and hadith citation restrictions exist. Hadith retrieval and independent scholarly/source review are not implemented. |
| Zakaria-specific knowledge | 10% | Safety rules explicitly prevent guessing local information. Approved mosque/community source ingestion, provenance review, freshness and retrieval are still outstanding. |
| Security and privacy controls | 75% | Verified-account auth, fail-closed DB rate limits, explicit-origin CORS, bounded payloads and session cancellation protections exist in code. Latest changes are untested; staging isolation and live two-account acceptance remain outstanding. |
| Automated QA and release verification | 55% | Targeted knowledge retrieval, integration and source-packet suites now pass in an isolated Linux sandbox; focused strict TypeScript checks covering the provider and its safety/request dependencies, lockfile install and dependency audit pass. Full application build, broad browser acceptance and database tests remain outstanding. |
| Staging and production release path | 10% | Staging plan and safe configuration gates are documented. No separately verified staging endpoint, approved credentials, release acceptance or deployment exists. |

### Overall estimates

- **Product/build progress: 60%** — weighted planning estimate across core app (20%), AI (20%), religious safety (15%), local knowledge (20%), security (15%) and QA (10%). The weighted mean is 59.5%, rounded to 60%. Deployment is tracked separately.
- **Verification progress: 60%** — planning estimate for completion of the verification workstream, not a pass rate. In an isolated Vercel Linux sandbox populated with the exact relevant files from the authorised GitHub connection: `npm ci --ignore-scripts` passed (92 packages), `npm audit --audit-level=moderate` reported 0 vulnerabilities, focused strict TypeScript validation passed, and 3 relevant Vitest suites passed (60/60: retrieval 43, retrieval integration 11, source-packet pipeline 6). Vitest: 5 suites, 95 tests passed (43 retrieval tests, 11 retrieval integration tests, 6 knowledge-packet pipeline tests, 29 live-provider transport tests, 6 bounded JSON reader tests). The provider suite was run from the exact relevant source snapshot; a response-body cancellation fixture was corrected to ensure the session switch occurs after body reading actually begins. The four rate-limit migrations passed 13/13 isolated PGlite checks across two runs. Coverage includes migration application, RLS enabled with no policies, SECURITY DEFINER/search_path, anon/authenticated table privilege denial, service-role privileges, denied direct RPC execution, counter increments, identifier and timestamp boundaries, the 500-row retention cap and exact 24-hour cutoff preservation. This is targeted evidence, not a full repository build or actual Supabase staging acceptance. Latest exact-head GitHub Actions runs #199 (real build), #103 (RC44 acceptance) and #26 (Windows fallback) still failed before any steps, with `runner_id=0`, empty runner names and zero steps.
- **Launch readiness: 27%** — deployment, exact-commit QA, staging isolation, approved knowledge content and operational credentials remain major blockers.

These numbers are intentionally conservative. They should move only when evidence changes, not merely when code is committed.

## RC91 change included in the current candidate

PR #22 includes migration `20261126180500_bounded_rate_limit_retention.sql` (commit `bafeb0ae30ce686cf943c5eb28e6a6769e01ba3f`). It adds an index and opportunistically removes at most 500 rate-limit rows older than 24 hours per RPC call. It preserves service-role-only execution. It is committed but unapplied and untested; it is not a scheduled cleanup guarantee.

## Critical launch blockers

1. Obtain an authorised runner or build environment with private repository access and execute the exact latest commit.
2. Complete real isolated-Supabase migration acceptance, including multi-session concurrent increments, stale-row pruning, service-role permissions and failure behaviour; PGlite checks do not replace this.
3. Establish a genuinely isolated staging Supabase project and separately configured staging function; do not repoint the production function.
4. Configure provider credentials only as staging server-side secrets, with spending limits and rotation.
5. Obtain authorised Zakaria Masjid/community source material, record provenance and approval, then build versioned retrieval with freshness and review controls.
6. Complete two-account, anonymous/expired token, origin, payload, timeout, cancellation, source-grounding and browser acceptance.
7. Obtain explicit release approval before merging or deploying.

## Safety and release status

- PR #22 and PR #23 remain drafts.
- No production or staging deployment has been performed.
- No database migration has been applied.
- No provider secrets have been inspected or configured.
- No religious/community content has been published or represented as officially approved.
- SSO and all authentication boundaries remain intact.


## RC92 source-provenance hardening (26 November 2026)

The application draft now tightens the knowledge retrieval trust boundary:
- Knowledge documents require a traceable source reference, a named approver, an approval timestamp and a last-reviewed timestamp at the type level.
- Runtime eligibility rejects missing or malformed approval/review timestamps, missing source references, non-HTTPS URLs and URLs containing embedded credentials. Documentary references remain supported when non-empty.
- Existing verified-status, explicit approval and category-to-provenance matching remain required.
- Corrected stale comments in `supabase/config.toml` that still described the endpoint as unauthenticated, IP-limited, fail-open and wildcard-CORS. The comments now match verified-account auth, fail-closed account rate limiting, explicit-origin control and server-side provider secrets; the actual function settings were not changed.
- Replaced the obsolete root README, which described an earlier demo-only app and three knowledge modules, with the current React/Edge Function architecture, eight empty knowledge categories, actual security gates, provider-not-configured state, verification commands and release limitations.
- Added `docs/RC92_KNOWLEDGE_INGESTION_PLAN.md` defining source classes, approval lifecycle, version/hash binding, freshness rules, retrieval provenance, prompt-injection handling and minimum acceptance tests. It is design-only; no content or approval authority was added.
- Regression coverage now includes missing references, unsafe URLs, embedded credentials, missing approval/review timestamps and a valid HTTPS reference.

This is a code and test change only. Targeted tests have now executed in an isolated Linux sandbox; full application build and browser acceptance remain unverified because GitHub Actions still cannot allocate runners. The eight Zakaria knowledge modules remain intentionally empty; no mosque timetable, announcement, programme, contact detail or religious source content has been added.

## RC92 alternate verification evidence (26 November 2026)

A legitimate workaround was used after repeated GitHub-hosted runner allocation failures. A Vercel Linux sandbox was reopened and populated only with the exact relevant source, test, package and lock files obtained through the authorised GitHub connector. No GitHub credentials or secrets were copied into the sandbox.

Verified in that isolated environment:
- `npm ci --ignore-scripts`: passed; 92 packages installed from the repository lockfile.
- `npm audit --audit-level=moderate`: passed; 0 vulnerabilities.
- Focused strict TypeScript check for the knowledge retrieval types, retrieval layer, eight empty modules and retrieval test files: passed.
- Vitest: 3 suites, 60 tests passed (43 retrieval tests, 11 retrieval integration tests, 6 knowledge-packet pipeline tests).
- The 43 retrieval tests include missing/unsafe provenance references, approval/review timestamps, timezone requirements, impossible calendar dates, leap years and timezone offset boundaries.

The targeted execution uncovered and fixed an over-escaped timestamp regular expression that rejected valid timestamps. It also identified stale integration fixtures missing the newly required source/approval/review metadata; those fixtures now use synthetic metadata and no real religious content.

GitHub runner fallback was also changed to Ubuntu 22.04 and Windows 2022. This did not solve runner allocation: latest exact-head runs #199, #103 and #26 all completed in about two seconds with runner_id=0, empty runner names and zero steps. This is infrastructure evidence, not an application test failure. The public [GitHub Status page](https://www.githubstatus.com/) reported Actions operational and no incident for 26 November 2026, so this project does not attribute the failures to a confirmed global outage; the precise runner-allocation cause remains unknown.

**Still not verified:** full-repository `npm test`, full `npm run typecheck`, production build/bundle audit, full Chromium/browser acceptance, database migration/concurrency/permission tests and staging acceptance. The isolated sandbox did not contain the entire repository.

## RC92 rate-limit migration verification

Added `docs/RC92_RATE_LIMIT_MIGRATION_VERIFICATION.md` with the expanded 13/13 isolated PGlite results. The four existing migrations applied in sequence; function security attributes and role grants were checked; anon/authenticated execution was denied; service-role increments returned 1 then 2; invalid inputs were rejected; and 600 stale rows were removed in bounded batches of 500 then 100.

This is PostgreSQL-compatible in-memory verification only. It does not establish real Supabase grants, multi-session concurrency behaviour, Edge Function integration or staging readiness. The migration remains unapplied.


## RC93 live-provider regression verification (26 November 2026)

The exact live-provider implementation and its supporting source files were transferred through the authorised GitHub connection into the isolated Vercel Linux sandbox. The existing `src/zakaria-ai/provider/__tests__/live.test.ts` suite was run alongside the three previously verified knowledge suites.

- **4 Vitest suites, 89/89 tests passed**: retrieval (43), retrieval integration (11), knowledge-pipeline integration (6), and live-provider transport (27).
- A focused TypeScript no-emit check passed for the provider, its test, bounded JSON reader, request limits, citation guard/scanner, Qur'an reference parser/metadata, and chat display/type dependencies.
- The live-provider tests cover authenticated bearer-token handling, fail-closed configuration, destination allowlisting, not-configured responses, HTTP/network errors, bounded history, secret-free payloads, logout/account-switch cancellation, response-body cancellation, redirect/cookie controls, malformed JSON, caller-aborted requests before fetch and caller cancellation during an in-flight fetch.
- The response-body cancellation test fixture initially raced: its stream's eager pull could occur before `liveProvider.generate` started. The test was corrected to create a zero-high-water-mark stream inside the mocked fetch and hold the read open until cancellation. The corrected suite passes 29/29.
- The fixture correction is committed on application PR #22 as `01571dd2188354a8547efebe296b7f5147d7a0e4`.

This remains focused verification against a partial source snapshot, not a full repository build, full typecheck, browser acceptance, real Supabase staging test or live provider test. No credentials were configured and no external AI request was made.


The live-provider suite was extended with two caller-signal cancellation regressions: an already-aborted caller signal must prevent fetch entirely, and aborting during an in-flight fetch must cancel transport. The final combined targeted run passed **4 suites / 89 tests**, with the focused TypeScript check still passing. The follow-up test commit is `ab2d2e3a92119606eee9af1cb6fd0ebace4f0038`.


## RC93 bounded-response reader verification follow-up (26 November 2026)

The existing `src/zakaria-ai/provider/__tests__/boundedJson.test.ts` suite was included in a fresh isolated Vercel Linux sandbox run alongside all four previously targeted suites.

- **5 Vitest suites, 95/95 tests passed**: retrieval (43), retrieval integration (11), knowledge-pipeline integration (6), live-provider transport (29), and bounded JSON reader (6).
- Bounded-reader coverage includes multi-byte UTF-8 split across chunks, declared content-length rejection, streamed byte-limit enforcement, invalid JSON, malformed UTF-8, pre-aborted signals, abort during a stalled body read, unread-stream cancellation and many-small-chunk decoding.
- The full available `src` Vitest set in this partial sandbox passed. A separate focused strict TypeScript no-emit check for `boundedJson.ts` and its test file also passed. The sandbox remains a selected source snapshot, not a complete repository checkout; this does not establish full `npm test`, full project typecheck, production build, browser acceptance or staging verification.

No application source was changed in this follow-up. The six-test file already exists on the application candidate branch; the new result closes a verification gap in the previous 89-test report. No credentials, external AI requests, database changes, deployment or release actions occurred.


## RC93 bounded-reader edge-case test expansion (26 November 2026)

Application PR #22 now contains three additional Vitest cases in `src/zakaria-ai/provider/__tests__/boundedJson.test.ts`, committed as `4f788036d8614bd8f9856e46952d366d42714f23`:
- Reject invalid byte limits (zero, negative, fractional, above the 1 MB ceiling and NaN).
- Reject malformed `Content-Length` values rather than trusting them.
- Confirm that streamed overflow cancels the response body immediately.

The updated test file was fetched back from GitHub and its blob SHA verified. A separate Node 22 built-in test harness exercised seven bounded-reader behaviours against a local copy of the current reader implementation: split UTF-8 decoding, header/body overflow, invalid JSON, malformed UTF-8, already-aborted signal, cancellation during a stalled read, invalid limits, malformed content length and streamed-overflow cancellation. **7/7 local harness tests passed.** This is a narrow, manually constructed check, not a Vitest run of the newly committed file. The three new Vitest cases remain pending execution on an authorised environment; the previous 95/95 Vitest result applies to the earlier test-file revision only.

No application runtime source changed. GitHub Actions reported no status checks for the new commit at the time of inspection. Full repository acceptance, exact-commit Vitest execution, full build, browser acceptance and staging verification remain outstanding. No secrets, provider calls, database changes, deployment, merge or religious-content publication occurred.
