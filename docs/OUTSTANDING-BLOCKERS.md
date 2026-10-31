> **October 27, 2026 (v71):** The material below includes historical v24–v70 checkpoint observations. Current v71 status and safeguards are authoritative in [`PROJECT-PROGRESS-v71.md`](PROJECT-PROGRESS-v71.md), [`STAGING-CHECKLIST-v71.md`](STAGING-CHECKLIST-v71.md) and `../REVIEW-READINESS.md`. Public under-13 client signup has been paused pending verified safeguarding; any older references below to checkbox-only signup describe previous versions, not the current UI. Live server-side signup policy is STILL NOT verified.

> **Historical detail.** This file retains older implementation notes, including an under-13 self-attestation checkbox that has since been removed from the v71 client. For the current source and release gates, see `../REVIEW-READINESS.md` and `PROJECT-PROGRESS-v71.md`.

# Zakaria AI — outstanding release blockers
- CI and PostgreSQL migration/RLS tests are now automated in `.github/workflows/zakaria-ai-ci.yml`, with local runner `npm run test:migrations:postgres`. Harness-source checks pass, but the database job has not yet executed in this environment; wait for a green CI run before relying on migration syntax or RLS behavior.
- A GitHub Actions CI workflow and disposable PostgreSQL migration/RLS smoke harness have been added. They are source-ready but have not run in this isolated environment because PostgreSQL tooling is absent and npm registry access fails with `EAI_AGAIN`. First green CI run is still required before treating the full build or migration as verified.
- Rate-limit source checks now explicitly assert fail-closed request ordering: missing client identity returns 503 before body parsing, and database rate limiting precedes body parsing/provider calls. This is not runtime evidence for the deployed gateway or database.

Current status: **prototype; not ready for full technical sign-off or public deployment**.

This list separates code work in the repository from checks/actions that require external access, a project owner decision, or a qualified reviewer. A source-level test is not proof that a hosted service works.

## Completed in the repository

- Islamic-only scope guard is implemented at the frontend/Edge boundary with regression cases for ordinary worldly requests.
- Groq/provider calls are server-side; response validation, bounded request handling, timeouts, and database-backed rate-limit handling are in source.
- Qur'an reference retrieval and translation provenance use the alquran.cloud `en.sahih` endpoint, labelled retrieval-only rather than tafsir verification.
- Zakaria/Rida learning and service records have source references and review dates; current prayer/event availability is not stored as permanent fact.
- Six Points and Five Masjid A'maals have separate learning records and are distinguished from the Five Pillars and from universal obligations.
- Auth, saved conversations, password recovery and account deletion have source code and drafted RLS migration. They are not live-configured or end-to-end verified.
- Latest dependency-free source-safety/mocked integration suite: rerun `npm run verify:offline` for the current total; it now includes explicit rate-limit request-order checks. TypeScript/TSX syntax scan: rerun `npm run syntax:scan` for the current file count. Heuristic hand-off secret scan is not a substitute for a full security audit. Full app typecheck/build and live integrations remain blocked until dependencies and external test services are available.
- A consolidated `npm run verify:offline` command, TypeScript syntax scan, heuristic secret scan and updated Windows verification runner are in place. Exact-reference hadith lookup is implemented in a separate server-only path with mocked tests; real API access/content review remain gates.

## Blockers requiring a network-enabled development environment

1. Restore dependencies with a successful `npm ci`. Current attempt fails in this environment with an npm exit-handler error after package registry access fails; `vitest` and required type packages are unavailable here.
2. Run `npm run typecheck`, `npm test -- --reporter=dot`, and `npm run build` after the clean install. These have **not** passed here.
3. Run `npm run check:zakaria-live` where the official site is directly reachable. This environment cannot fetch the official pages from Node, so it cannot certify parser compatibility with the raw current HTML. If the live table format changes, adjust the parser only after examining official source output. The Events page must continue to fall back safely when no structured current event data is available.
4. Do a manual browser smoke test: responsive layout, keyboard/accessibility basics, navigation, demo mode label, send/error/retry/clear behaviour, sign-up/sign-in, reset, save/load/delete, and account deletion.

## Blockers requiring a dedicated non-production Supabase project

1. Review and apply the migrations to a dedicated **non-production** database only; verify the RLS and rate-limit RPC grants before use.
2. Configure Supabase Auth URLs and recovery redirect allowlist, the Edge Function, and server-side secrets (`ZAKARIA_AI_PROVIDER_KEY`, optional `ZAKARIA_AI_MODEL`, and the standard Supabase environment values required by the function). Do not put provider or service-role credentials in `VITE_*` settings or source control.
3. Run real tests with dummy accounts: signup, email confirmation where enabled, sign-in/out, reset/recovery, profile changes, saved-chat CRUD, cross-user access attempts, deletion cascade, rate limit behaviour and malformed/oversized requests.
4. The Edge Function now rejects `x-forwarded-for` / `x-real-ip` by default and only reads them when `ZAKARIA_TRUST_PROXY_IP_HEADERS=true`. Before setting that variable, validate that the deployed gateway overwrites these headers and callers cannot spoof them. Otherwise chat intentionally returns HTTP 503. Do not launch the unauthenticated endpoint publicly based on rate limiting alone; CORS and a rate limiter are not authentication or comprehensive abuse protection. Configure ZAKARIA_AI_ALLOWED_ORIGINS with the exact HTTPS website origin(s) on the deployed chat Edge Function; the browser origin check now denies unlisted origins.
5. Review browser `localStorage` session-token exposure, privacy notice, data retention/deletion, and the new age-category data flow before collecting real user data. Exact age is not stored, but the category is stored in the profile and auth metadata. The under-13 checkbox is only self-attestation; no real children’s accounts until UK child-safety, age-assurance, parental-consent, privacy and safeguarding requirements are reviewed and implemented.

## Religious content and media gates

- **Hadith:** a narrow server-side exact-reference path and mocked tests are implemented for six collections. It is not live-key-tested and is not an independent authenticity/fiqh verifier. Request an official Sunnah.com API key, confirm current schema/terms, test in a non-production environment, and obtain qualified content review before release. The lookup secret is `SUNNAH_COM_API_KEY` and must remain a Supabase Edge Function secret. See `HADITH-AND-EMASJID-LIVE-COMPLIANCE.md`.
- **Zakaria approval:** a named authorised mosque representative must review local records and approve or correct them. A citation to an official page does not imply that Zakaria Masjid endorses this app.
- **eMasjid Live:** no recordings were ingested. Obtain written permission from the content producer/rights holder and clarify whether transcription, excerpts, embeddings and model use are allowed. Follow the provider's official usage methods; do not use raw streams or third-party relaying.
- **Complex rulings:** the assistant is not an Imam/Mufti. Keep clear referrals to qualified scholars, respect scholarly differences, and avoid claims of scholarly consensus without evidence.

## Final gates

- Independent reviewer reads the security report and has the editable source folder, not just a PDF/screenshot. Reviewer feedback should be recorded and addressed.
- Only after the technical, religious, privacy and operational gates pass: agree explicit pilot approval, deployment target, rollback/monitoring plan and responsibility for updates. No live migration, paid service, deployment or launch has been performed by this work.

- Latest migration-harness review fixed missing `DECLARE` keywords in two PostgreSQL smoke-test blocks and added regression coverage. The migration comment headings were normalized for readability only; they were already inside valid block comments. PostgreSQL execution remains outstanding.
- Safety hardening: the local PostgreSQL migration runner now refuses to run unless `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1` is explicitly set and `PGDATABASE` contains `test` as a delimited word. This is a guardrail only; always use an empty disposable database. The CI migration job supplies the opt-in for its throwaway `zakaria_test` database.

- Disposable-database guard verified locally: missing `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1` and a non-test `PGDATABASE` both exit before any database connection. This protects against accidental misuse but does not replace choosing an empty disposable database.

- **Client-IP trust hardening (24 October 2026):** forwarding headers are now opt-in via `ZAKARIA_TRUST_PROXY_IP_HEADERS=true`; missing opt-in fails closed. The source regression suite covers default rejection and explicit opt-in. This does not establish what the live Supabase gateway does; validate in a non-production project before enabling the flag.

- **Age-aware content and daily Deen — PARTIAL (source/data tests only):** signup derives one of six age categories; only the category is stored, and the live prompt uses it for age-appropriate presentation. The daily Qur’an/hadith cards use curated references, paraphrased meanings and age-specific reflections. The age-category migration is unapplied, content has not had independent scholarly review, and under-13 permission is not verified parental consent. Do not launch this with real children until legal, privacy and safeguarding review is complete.

- The PostgreSQL smoke SQL now includes age-category constraint acceptance/rejection. Its source-level harness check passes, but the SQL has not executed locally; require the disposable PostgreSQL CI job to pass.

### Main release-gate continuation — 24 October 2026

- **Dependency restoration attempted again:** `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000` failed. The npm log records registry requests failing with `EAI_AGAIN` and npm ending with `Exit handler never called!`; the local npm cache has no cached package payloads. No clean install was achieved.
- **Full Vitest:** BLOCKED — `npm test` reports `vitest: not found`.
- **Full typecheck/build:** BLOCKED — `npm run typecheck` and `npm run build` fail on missing React, React DOM, Babel, Chai and other type definitions from the incomplete dependency tree. Do not treat these as passing checks.
- **Disposable PostgreSQL harness guardrails:** PASS — tested that the runner exits with code 2 before connecting when the explicit opt-in is absent, and also refuses `PGDATABASE=production`.
- **Actual migration/RLS execution:** NOT RUN — `psql`, Docker and Supabase CLI are absent from this runtime. The GitHub Actions workflow has not been run from this workspace.
- **Latest source checks:** `npm run verify:offline` PASS — 330/330 assertions across 18 suites; `npm run syntax:scan` PASS — 73 TypeScript/TSX files with zero syntax diagnostics; `npm run scan:secrets` PASS — heuristic scan only; age/daily-Deen smoke PASS — 20/20; rate-limit privacy smoke PASS — 11/11; saved-conversation DB-hardening source smoke PASS — 12/12.
- **Scope reminder:** these source/mocked checks do not prove the app builds, the SQL executes, live provider/API access works, or browser/auth flows are correct. No hosted service, database, secret or deployment was changed.
- **Next required action:** run `npm ci`, Vitest, typecheck and build in a network-enabled environment, then execute migrations/RLS tests only against a fresh disposable PostgreSQL/Supabase test database and require a green CI run before release.


### 24 October 2026 — response privacy header hardening

- **Implemented locally:** shared chat Edge Function responses now set `Cache-Control: no-store, max-age=0`, `Pragma: no-cache`, `X-Content-Type-Options: nosniff`, and a UTF-8 JSON content type. CORS advertises only POST and OPTIONS.
- **Source regression:** 4/4 new assertions pass; offline suite is now 334/334 assertions across 19 suites. Syntax scan remains 73 files / zero syntax diagnostics; heuristic secret scan passes.
- **Still outstanding:** validate deployed response headers and browser behaviour in non-production. This does not remove the need for full dependency-backed tests, live integration checks, privacy/legal review or security review.

### Qur'an lookup redirect policy — 24 October 2026

- **Source implementation complete:** frontend and Edge Function Qur'an lookups reject redirects using `redirect: "error"`; an explicit verse lookup that fails returns a dedicated HTTP 424 error, and the frontend shows an honest retry message instead of asking the model to recreate the verse from memory.
- **Still outstanding:** execute the authored Vitest tests and verify against the live API / deployed non-production Edge Function once dependencies and network access are available. Do not describe this as a live integration test.


## Added in the 25 October continuation pass

- Accessibility controls, offline glossary definitions, a read-only community-alerts feed, and the community-alerts migration have been added to the isolated working copy.
- The alerts feed intentionally shows no cached or fabricated content if configuration/network access fails. The SQL migration remains unapplied.
- The current migration test additions cover published/source-verified requirements, start/expiry windows, anonymous visibility, and denial of anonymous writes, but need a real disposable PostgreSQL run.
- Full dependency-backed typecheck, Vitest, and production build still need a network-enabled environment with a successful clean install. No deployment or hosted database change has been made.
