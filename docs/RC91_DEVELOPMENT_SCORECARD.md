# Zakaria AI — RC91 development scorecard

**Snapshot:** 27 November 2026 — RC106 complete migration-history recovery and historical progress reconciliation  
**Source of truth:** `patelumair07-del/Zakaria-AI-Bolt`  
**Active application candidate:** PR #22, branch `fix/rc88-vite-6.4.6-security`  
**Documentation candidate:** PR #23, branch `docs/rc89-staging-security-clarity`

These percentages are planning estimates, not automated measurements or claims that the latest candidate has passed acceptance. Verification progress is reported separately from product/build progress and launch readiness. A capability counts as complete only when it is implemented, appropriately tested, and verified in the target environment. A feature that is coded but has no approved data, credentials, or deployment is not counted as launch-ready.

## Progress estimates

| Workstream | Estimate | Evidence and remaining work |
|---|---:|---|
| Core application foundation | 85% | Native revision, progress and roadmap routes are now wired. Full application typecheck, test suite, production build and Chromium acceptance passed in the isolated Vercel sandbox. Hosted GitHub CI status checks remain blocked by runner allocation. |
| AI chat and provider integration | 62% | Secure server-side handler, verified-account auth and privacy-safe account-HMAC rate limiting exist. A separately named staging source is now tracked and hard-disables provider spend. Live AI remains deliberately disabled pending staging acceptance and separate provider/cost approval. |
| Religious safety and source grounding | 75% | Explicit Qur'an verse retrieval, citation scanning, fallback responses, and hadith citation restrictions exist. Hadith retrieval and independent scholarly/source review are not implemented. |
| Zakaria-specific knowledge | 10% | Safety rules explicitly prevent guessing local information. Approved mosque/community source ingestion, provenance review, freshness and retrieval are still outstanding. |
| Security and privacy controls | 77% | Verified non-anonymous account auth, keyed HMAC identifiers, fail-closed DB rate limits, explicit-origin CORS, bounded payloads and session cancellation protections exist. Revised migration checks pass in PGlite; live Supabase grants, concurrency and two-account acceptance remain outstanding. |
| Automated QA and release verification | 82% | Full application suite last passed at RC104 (64 Vitest files / 1,877 tests and 107 Node tests), typecheck, production build, dependency and bundle audits, Chromium suites, synthetic staging suites, offline acceptance and deterministic release transfer. Deno 2.9.6 check/lint passed for main and staging Edge Functions; 10 transport tests and 8 staging parity checks passed. RC106 migration preflight scenarios passed 13/13 and archive-integrity tests 6/6 in local Node harnesses. Hosted CI, live Supabase staging and physical-device acceptance remain outstanding. |
| Staging and production release path | 18% | A dedicated Supabase staging project and deployed endpoints exist; source/config are tracked and the 20-entry migration history now has exact log-backed SQL restored in the active repository. One newer local migration remains pending and unapplied. Deployed functions remain on the older staging build, no test accounts exist, and no staging acceptance or release deployment has occurred. |

### Overall estimates

- **Product/build progress: 62%** — weighted planning estimate across core app (20%), AI (20%), religious safety (15%), local knowledge (20%), security (15%) and QA (10%). Using the current row estimates (85, 62, 75, 10, 77 and 82), the weighted mean is 62.4%, rounded to 62%. Deployment is tracked separately.
- **Verification progress: 76%** — planning estimate, not a pass rate. The last full application run at RC104 passed `npm test` (64 Vitest files / 1,877 tests and 107 Node tests), typecheck and production build; dependency audit reported 0 vulnerabilities, credential-pattern audit checked 23 files and the JS budget remained 294,993 initial bytes with 14 deferred chunks. Twelve Chromium suites passed **2,891 assertions**; synthetic staging suites passed **456 checks**; nine offline checks passed **102,191 assertions**; deterministic release transfer passed for 23 files, 117 chunks and 626,892 bytes. The revised HMAC-only rate-limit migration passed 8/8 sequential isolated PGlite checks. Deno 2.9.6 check/lint and 10 transport tests passed; staging-source parity passed 8/8. RC106 migration preflight scenarios passed 13/13 and archive-integrity tests passed 6/6 in local Node harnesses. The 20 remote migration sources are now reconciled with exact active version/name files. This does not replace hosted GitHub CI, live Supabase staging, live provider testing or physical-device acceptance.
- **Launch readiness: 31%** — staging deployment and application of the pending migration, two-account acceptance, hosted CI, approved community knowledge and operational credentials remain major blockers.

These numbers are intentionally conservative. They should move only when evidence changes, not merely when code is committed.

## RC91 change included in the current candidate

PR #22 includes migration `20261126180500_bounded_rate_limit_retention.sql` (current blob `fdd7b1619acb9f2f27268604118448119112bcf1`). The superseded 24-hour/general-text version was replaced after reviewing the live RPC contract. The current migration accepts only `ip-hmac-v1` and `account-hmac-v1` identifiers, keeps minute-aligned windows, retains the existing two-minute horizon and removes at most 500 stale rows per invocation. It preserves service-role-only execution and remains unapplied to Supabase.

## Critical launch blockers

1. Restore an authorised GitHub-hosted runner or connect an approved external CI runner so the latest commit receives recorded hosted status checks; isolated Vercel results are not a substitute for GitHub CI.
2. Migration source history is now reconciled: all 20 remote versions have exact active SQL files. Keep `20261126180500_bounded_rate_limit_retention.sql` pending until explicit staging approval, then run a reviewed dry-run and apply only with approval.
3. With explicit staging approval, deploy the tracked staging function to the existing dedicated staging project, apply only the reviewed HMAC migration, then verify actual grants, concurrency, two-account isolation, anonymous/expired token rejection, CORS and failure behaviour. Do not repoint the production function.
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

This is a code and test change only. Full application build, typecheck, unit suite and browser acceptance have since passed in an isolated Vercel Linux sandbox; GitHub-hosted CI status checks remain unavailable because runner allocation fails before steps. The eight Zakaria knowledge modules remain intentionally empty; no mosque timetable, announcement, programme, contact detail or religious source content has been added.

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

The updated test file was fetched back from GitHub and its blob SHA verified. A separate Node 22 built-in test harness exercised seven bounded-reader behaviours against a local copy of the current reader implementation: split UTF-8 decoding, header/body overflow, invalid JSON, malformed UTF-8, already-aborted signal, cancellation during a stalled read, invalid limits, malformed content length and streamed-overflow cancellation. **7/7 local harness tests passed.** This was a narrow, manually constructed check performed before the expanded Vitest cases ran. The three new cases were subsequently included in the full npm test run; the current candidate passes 64 Vitest files and 83 Node tests, including the expanded bounded-reader coverage.

No application runtime source changed in the bounded-reader follow-up. The later RC94 candidate includes the full suite result: 64 Vitest files and 83 Node tests passed, including the expanded bounded-reader cases. Full typecheck and production build also passed in the isolated sandbox. GitHub Actions still reports no status checks for the latest commit because runner allocation fails before steps. Real staging, live provider calls, database changes, deployment, merge and religious-content publication remain outstanding.


## RC94 blocker-first verification and release-path fixes (26 November 2026)

Application PR #22 now points to `0bca8146f952d80512e255072ee5a9d312beabd6`. The blocker-first pass corrected the missing native `/revision`, `/progress` and `/roadmap` route wiring, stabilised lazy-route and course-switch browser assertions, aligned progress milestone checks with the current target rubric, and corrected the staging-consent test to wait for SPA navigation and match the rendered error/retry accessibility labels.

A further release-path blocker was found: Vite's generated `.vite/manifest.json` was rejected by the release-transfer path guard. The guard now permits only the exact `.vite` directory and `.vite/manifest.json` file; arbitrary hidden paths such as `.env`, traversal paths and symlinks remain rejected. A regression test covers the allowlist and rejection boundary.

### RC94 verification evidence

- `npm run typecheck`: passed.
- `npm test`: 64 Vitest files passed; 83 Node tests passed (including the new Vite-manifest release-transfer regression).
- `npm run build`: passed; 294,993 initial JavaScript bytes and 14 deferred chunks.
- `npm audit --audit-level=moderate`: 0 vulnerabilities.
- Production bundle credential-pattern audit: 23 files checked, passed.
- Chromium: 12 suites, 2,891 assertions passed; RC44 covered 165 route visits and 1,572 checks.
- Synthetic staging acceptance: 456 assertions passed across encrypted backup (126), timetable review (210) and live-AI consent (120). All requests were intercepted by local fixtures; no real Supabase or provider endpoint was called.
- Nine offline verification scripts: 102,191 assertions passed.
- Rate-limit migrations: 13/13 isolated PGlite checks passed. No migration was applied to Supabase.
- Release transfer: 23 files, 117 chunks and 626,892 bytes packed and restored; SHA-256 manifest verification and byte-reproducibility check passed. The result explicitly records `productionApproval: false`.

The source files changed on the application candidate were fetched back and blob-hash checked against the GitHub PR branch before final validation. The Vercel sandbox is an isolated build/test environment, not a Vercel deployment. GitHub Actions still has no status records for the latest commit (`0bca8146...`); hosted runner provisioning remains a blocker.

### Still blocked — do not release

1. GitHub Actions runner allocation and hosted CI status checks.
2. Real isolated Supabase migration, grant, concurrency and Edge Function acceptance.
3. A separately isolated staging project/function and approved server-side provider credentials.
4. Approved Zakaria Masjid/community source content and provenance review.
5. Physical-device/manual accessibility, privacy and two-account acceptance.
6. Explicit release approval.

No production or staging deployment, database mutation, provider credential setup, provider call, PR merge or religious-content publication occurred.

## RC95 live staging reconciliation — 27 November 2026

A read-only audit was performed against the Supabase project already hard-coded as the dedicated staging target in `src/features/rc35/stagingSession.ts`. This corrects the previous status wording: **a staging project and endpoints do exist**; the blocker is deployment/source drift and deliberately disabled AI, not a missing project.

### Confirmed live environment state

- Supabase project `xuibdmkeuuildziobylk` is `ACTIVE_HEALTHY` in `eu-west-1`.
- Two Edge Functions are deployed and active: `zakaria-ai-chat-staging` and `zakaria-timetable-staging`. Both report version 2 and last update 31 October 2026. Both report gateway `verify_jwt=true`.
- The deployed chat function explicitly hard-codes `providerKey = ""` with the comment `STAGING ONLY: no Groq charges`. It returns `mode: "not-configured"` for ordinary model responses. This is intentional cost protection, not a transient browser failure.
- The deployed chat handler currently uses hashed client/IP identifiers for rate limiting. It does not independently call `auth.getUser` or reject `user.is_anonymous`; gateway JWT verification alone is not proof of a non-anonymous signed-in user.
- The current application candidate contains a newer tracked handler at `supabase/functions/zakaria-ai-chat/{index.ts,transport.ts}` which verifies the supplied user token with Supabase Auth, rejects anonymous users, and rate-limits by verified account ID. However, the repository has no `zakaria-ai-chat-staging` or `zakaria-timetable-staging` source directory, and `supabase/config.toml` only defines `zakaria-ai-chat`. The active staging functions are therefore not reproducible from the current repository branch.
- The staging Auth project currently has **0 registered users**, so real two-account isolation and live session acceptance cannot yet be performed.
- The staging database has 20 migration versions recorded through 22 November 2026. The candidate migration `20261126180500_bounded_rate_limit_retention.sql` is not applied there. The existing `increment_rate_limit(text,bigint)` RPC is present; read-only privilege checks confirmed anon and authenticated cannot execute it, while service_role can.
- All 13 inspected public tables report RLS enabled. Security Advisor INFO findings identify three intentionally policy-free internal tables: `account_deletion_attempt_windows`, `ai_provider_daily_budget`, and `rate_limit_windows`. No policy or grant changes were made.
- Performance Advisor reports nine RLS init-plan optimisation notices, one missing covering index on `zakaria_review_drafts.user_id`, and 12 currently unused indexes. With zero registered accounts and no demonstrated workload, these are recorded as optimisation candidates, not release blockers.

### Required blocker resolution

1. Reconcile the deployed staging chat and timetable function sources into the repository, with an explicit staging config entry and reproducible deployment bundle.
2. Review the deployed staging function's authentication boundary and replace the current IP-only/non-user-verified path with the tracked verified-account implementation.
3. Review and apply the pending bounded-retention migration to staging only after explicit staging approval and a migration acceptance run.
4. Create two authorised test accounts through the normal Auth flow, then execute real two-account isolation, session-expiry, anonymous-token rejection, CORS/origin and rate-limit tests.
5. Keep model-provider activation disabled until provider credentials, spending controls and actual cost approval are separately authorised. Do not substitute production endpoints or credentials.

This was a read-only audit. No Edge Function was deployed, no SQL migration or other database write was run, no Auth user was created, no provider secret was inspected, no model request was made, and no content was published. PRs #22 and #23 remain drafts. Hosted GitHub runner allocation remains a separate blocker; the independently verified Vercel sandbox results recorded above remain test evidence, not hosted CI status.

## RC96 staging function source parity and privacy-safe account rate limiting — 27 November 2026

The application draft now contains a deployable, separately named staging function source without changing the live Supabase project:

- Added `supabase/functions/zakaria-ai-chat-staging/index.ts` and `transport.ts`.
- The staging handler is byte-identical to the reviewed `zakaria-ai-chat` handler except for one intentional provider gate: `STAGING_PROVIDER_ENABLED = false`. Even if a provider key were present in the staging environment, the source cannot make a paid provider call while that gate remains false.
- Added `[functions.zakaria-ai-chat-staging]` to `supabase/config.toml`. Gateway `verify_jwt = false` is used only because this handler independently calls Supabase Auth `getUser`, requires a real non-anonymous account and rejects missing/invalid user tokens before request processing. This is not anonymous access.
- Added `scripts/rc95-staging-source-parity.test.mjs` to keep the staging handler and bounded transport in sync with the reviewed main handler, verify the staging provider-off gate, and assert the authentication-before-rate-limit order.

### Rate-limit compatibility correction discovered during live schema review

The live staging database's existing `increment_rate_limit` RPC accepts only `ip-hmac-v1:<64 lowercase hex>` identifiers and minute-aligned windows. The first staging draft passed a verified account UUID directly; that would have failed closed with HTTP 503. The previous repository migration also risked loosening the live function's HMAC-only identifier validation and extending retention from two minutes to 24 hours.

Those issues are corrected in the pending migration and tracked handler:

- Added `hashAccountIdentifier` to the shared transport. It accepts only a valid UUID, HMACs a domain-separated account identifier with the server-only Supabase service-role key, and returns `account-hmac-v1:<64 lowercase hex>`. Raw account UUIDs are never sent to the rate-limit RPC.
- Both main and staging handlers use that HMAC value before the database call. The staging parity check enforces this.
- Updated `20261126180500_bounded_rate_limit_retention.sql` to accept only the two explicit HMAC namespaces (`ip-hmac-v1` and `account-hmac-v1`), preserve minute-aligned window validation and the one-minute future bound, retain only the two-minute window horizon, prune at most 500 stale rows per call, retain the `pg_catalog, public` search path, and keep service-role-only RPC execution.
- The live staging database currently has no identifier CHECK constraint; the HMAC restriction is enforced inside its existing SECURITY DEFINER RPC. The live function's current search path and two-minute cleanup behavior were read-only inspected.

### RC96 verification evidence

Executed in the isolated Vercel Linux sandbox using exact GitHub-sourced files from application PR #22:

- `npm test`: **64 Vitest files passed; 91 Node tests passed; 0 failures**.
- New staging parity/security tests: **8/8 passed**, including deterministic HMAC namespace/format checks, no raw UUID persistence, auth-before-hash-before-rate-limit order, migration invariants, and provider hard-off.
- `npm run typecheck`: passed (application TypeScript project; not a Deno check).
- `npm run build`: passed; 10 build-time Node tests passed, credential-pattern audit checked 23 files, and the initial JavaScript budget remained 294,993 bytes with 14 deferred chunks.
- `npm audit --audit-level=moderate`: 0 vulnerabilities.
- Python TOML parser: both function entries parse and retain the intended handler-owned JWT verification setting.
- Revised rate-limit migration executed in an isolated PGlite database: **8/8 checks passed**. It verified SECURITY DEFINER and pg_catalog-first search path, role grants, rejection of raw IP/UUID/email/arbitrary identifiers, both HMAC namespaces, atomic increments, invalid timestamp rejection, exact 500-row deletion batches, preservation of the exact two-minute cutoff, and the stale-row index.

**Historical RC96 limitations (superseded by RC102):** Deno was not installed in that earlier isolated sandbox, so no Deno check was claimed at RC96. RC102 later recovered Deno 2.9.6 and completed source check/lint and transport tests. The Supabase CLI deployment test and live two-account staging acceptance remain outstanding. The deployed staging functions and database remain unchanged; two-account live staging acceptance is still pending. The repository migration history and live project's 20 recorded migration versions also require a deliberate reconciliation review before any migration is applied. Hosted GitHub Actions still has no status checks for the application head because runner allocation fails before workflow steps. PR #22 remains a draft.

No staging or production deployment, database write, Auth-user creation, provider-secret access/configuration, live model request, PR merge or community-content publication occurred.



## RC98 historical migration-history snapshot — superseded by RC106 (27 November 2026)

### Recovered historical progress figures

The historical v128/v131 records have now been located in branch `zakaria-v153-original-vision-100`:
- **IP 99.2%** — subjective internal code/source implementation planning estimate; v131 restored the v128 editorial baseline after v130 temporarily used an older 97.7% estimate.
- **PLR 55.5%** — subjective public production launch-readiness planning baseline, unchanged through v128–v131. The original label is PLR, not LPR.
- v131 recorded 0/5 external verification items independently verified and stated that full React/Vite, live AI/account and offline service-worker checks still lacked passing evidence.

These historical figures are not directly comparable to RC54's later IP/VP/LPR 81/72/16 tracker or the current RC96 62/73/28 scorecard. They do not change current estimates.

### Migration source recovery

- Live staging migration ledger: 20 versions.
- Current application branch: four active migration files.
- Recovered 15 historical SQL source candidates from `zakaria-v158-privacy-navigation-release-qa`; all 15 were archived outside `supabase/migrations/` and re-fetched with exact historical Git blob SHA matches.
- Fourteen candidates match 14 live ledger names (70% name-match candidate coverage). Exact applied-SQL equivalence confirmed: 0/20; no authoritative applied-SQL artifacts have been obtained.
- Six remote entries still lack original SQL: `restrict_rls_auto_enable_function_execution`, `optimize_zakaria_rls_and_foreign_keys`, `repair_zakaria_saved_source_validation`, `zakaria_rc22_private_records_and_unapproved_drafts`, `zakaria_rc22_draft_source_allowlist`, and `zakaria_rc31_optional_encrypted_staging_vault`.
- One extra historical source candidate, `fix_saved_conversation_json_precedence`, has no matching remote ledger entry and remains unclassified.

### Current schema evidence — read-only

Catalog-only inspection confirms 13/13 public tables have RLS enabled. The RC22 personal-records and review-drafts tables and RC31 encrypted-vault table are present with owner-scoped policies; the source allowlist and nonpublication/unauthorised draft constraints are present; the saved-conversation validator contains the corrected JSONB source expression. The `zakaria_review_drafts(user_id)` index remains absent, matching the earlier Performance Advisor warning. This proves current schema state only, not original migration authorship or exact applied SQL.

### Safe CLI interpretation

Current Supabase CLI documentation says `db pull` requires a running Docker-compatible daemon, creates a local migration snapshot, and can optionally insert a remote migration-history row. `migration repair` mutates only the migration ledger; it does not apply or recover SQL. Neither command was run. Do not use history repair to disguise missing migration bodies.

See:
- `docs/migration-recovery/README.md`
- `docs/migration-recovery/manifest.json`
- `docs/migration-recovery/RC98-CATALOG-INVENTORY.md`
- `docs/RC97_PROGRESS_METRIC_RECONCILIATION.md`

The migration-history blocker remains open. No staging or production writes, migration applications, function deployments, Auth user creation, provider calls, or release actions occurred. Current product/build 62%, verification 73%, and launch readiness 28% remain unchanged.


### Latest hosted CI diagnosis — application PR #22

The current application head `0ea2e203487239e3bfc2934f67f655ab37e9981c` has seven completed failed GitHub Actions check runs across:
- RC90 Windows verification fallback — run `45960279675`
- RC44 Full application acceptance — run `45960279718`
- Zakaria AI - Real React Build Proof — run `45960279798`

All seven jobs report `runner_id=0`, an empty runner name, and `steps=0`; each failed within approximately two seconds of job start. This confirms these failures occurred before workflow steps executed. They are runner-allocation failures, not evidence that the application test suites themselves failed. They still leave hosted CI uncertified. Isolated Vercel verification remains separate evidence and cannot turn these checks green.


## RC100 historical PR12 source recovery — superseded by RC106 (27 November 2026)

A targeted historical PR search found PR #12, `zakaria-v153-database-chat-reliability`, head `56b5c50e52a3287450f932de535cc92bdace1912`. Its original diff contains the exact source files for two previously missing ledger entries:

- `20261031192357_optimize_zakaria_rls_and_foreign_keys.sql` — 11,879 bytes; source blob `d048484c4d22ca26b9f95978ca51d220f895d79f`.
- `20261031192512_repair_zakaria_saved_source_validation.sql` — 9,871 bytes; source blob `3fe64a127e986bab28dd23d44d4cf0acbcfd34b7`.

PR #12 explicitly records both as applied on 31 October 2026 using the exact server-returned migration versions and SQL. Both files were fetched from that historical PR head, copied to `docs/migration-recovery/source-candidates/`, and re-fetched from the documentation branch with exact Git blob SHA and byte-size matches.

Migration recovery accounting is now:
- 17 archived SQL candidates (15 from v158 + 2 from PR #12).
- 16/20 remote migration names have a matching candidate source filename.
- Four source files remain missing: `restrict_rls_auto_enable_function_execution`, `zakaria_rc22_private_records_and_unapproved_drafts`, `zakaria_rc22_draft_source_allowlist`, `zakaria_rc31_optional_encrypted_staging_vault`.
- Independently exported applied-SQL equivalence remains 0/20. PR #12 is strong historical attestation for two files, but the database has not supplied an independent applied-SQL export.

The optimization migration's three FK indexes cover review actions, reviewer grants and community-alert creators. They do not cover the separate current `zakaria_review_drafts(user_id)` warning.

At RC100, no active migration files had yet been restored. RC106 supersedes that state: all 20 exact remote migration files are now active in the repository. No migration was applied and no remote database or ledger was changed. Full provenance is in `docs/migration-recovery/README.md`, `manifest.json` and `RC98-CATALOG-INVENTORY.md`.


## RC106 — complete migration-source recovery and Deno verification (27 November 2026)

A read-only query of Supabase staging `postgres_logs` recovered the exact submitted SQL bodies for all 20 remote migration versions. Each log-backed source was restored to the active application branch under its exact version/name filename. The active branch now has 20/20 exact remote migrations plus one newer pending migration. Three stale 16 October filenames were removed from the active directory; historical copies remain archived.

- Active remote migration source matches: 20/20.
- Unresolved remote migration sources: 0.
- Active version/name conflicts: 0.
- Pending local migration: 1 (`20261126180500_bounded_rate_limit_retention.sql`), not applied.
- Recovery archive: 35 files; Git blob SHA and byte-size checks 35/35.
- Preflight scenarios: 13/13; archive-integrity tests: 6/6.
- Deno 2.9.6 check/lint passed; transport tests 10/10; staging parity 8/8.

The preflight result is `RECONCILED_WITH_PENDING`. No database migration was applied, no Edge Function was deployed, no provider secret was configured, no Auth user was created and no PR was merged. This is source-history reconciliation, not live staging acceptance.
