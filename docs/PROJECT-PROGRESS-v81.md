# Zakaria AI v81 — Implementation and launch readiness report

**Release date:** 28 October 2026. This is an independent proof-of-concept for the Zakaria community, **not** an official mosque service or a scholar.

## Two estimates, clearly separated

- Implementation: **84.0%** (previously 81.8%). This is a subjective workstream estimate, reflecting opt-in seven-day personal Salah tracking, account/device separation, encrypted backup restore/download, and the repaired chat-archive async privacy race.
- Evidenced production launch readiness: **51.0%** (previously 50.0%). A small increase is warranted by executable cryptographic tests, independent TypeScript compilation of the new engines, and actual Chromium execution of the compiled engines; no live deployment or production build was tested. It would be unjustifiable to raise this score massively without those gates.

These are planning indicators, **not** scientific probabilities, security audits, or scholarly validation. Source and standalone browser tests cannot replace a live tested application.

## New product features

1. **My Salah record:** optional record of self-reported prayers, Fajr/Dhuhr/Asr/Maghrib/Isha. User can edit checkmarks for the last seven Europe/London calendar days. There are no streaks, rankings, penalty language or claims of completion/missed status. Does not predict mosque prayer times or Friday Jumu'ah attendance.
2. **Account-separated private records:** guest and each Supabase user have their own localStorage key. React `key` tied to account identity prevents reused component state from briefly displaying another account's records. The app does not call a server from this feature.
3. **Opt-in and delete:** disabled initially; explicit enable, clear-all and disable (with confirmation). Browser storage is not encrypted. Anyone with access to a shared/unlocked browser profile may access it. Expired dates are removed from displayed data and pruned when the app next reads the record; no automatic expiry if the site is never reopened. Deleting browser storage does not delete independently exported files.
4. **Encrypted backups:** same authenticated-encryption scheme already used for study notes and saved conversations, with new `salah-record` purpose separation, 12–256 character password, file size caps and confirmation before restore. Decrypted data is validated again and restricted to recent days.
5. **Chat-archive race fix:** pending async import/decryption is invalidated on tab hide, page exit, account change or component unmount. The visibility listeners are now registered before any archive is unlocked. React StrictMode effect-replay compatibility restored.

## Test evidence

- New dependency-free smoke tests: Salah/date/retention/account isolation, encrypted backup tampering/purpose/password checks, private archive async lifecycle.
- Separate compiled-engine Chromium test: standalone TS engines are compiled by `tsc` and loaded into a real headless Chromium page for date, parsing, encryption guard and account-key checks. **This is not the React UI and does not exercise real browser localStorage due to environment restrictions.**
- Legacy offline tests continue to cover a large deterministic assertion set, but most of the count comes from repeated/generated Qur'an-reference boundary checks rather than unique religious factual validation.
- Full `npm ci --offline`: **blocked** by missing cache entry for `yallist@3.1.1`; public npm DNS unavailable. Therefore Vite production build, Vitest and React UI browser tests remain **not run**.
- PostgreSQL binaries and running database are not present here, so migrations/RLS/concurrency tests have **not run against PostgreSQL**.
- No real staging URL, Supabase project, Groq credentials, approved mosque timetable or mosque/scholar sign-off have been supplied. No production launch authorization.

## Critical next steps for the maintainer

1. In a normal internet-connected Node 22+ environment, run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist`, and `npm run smoke:browser`. Fix every failure before staging.
2. Execute `bash scripts/test-postgres-migrations.sh` only on an empty disposable **local** `zakaria_test` database with `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1`; never point this destructive harness to production.
3. Deploy to a private HTTPS staging host, with correct Supabase project settings, and run `ZAKARIA_STAGING_URL=https://your-staging-host npm run verify:staging`; verify the actual sign-in, account switching, saved chats, notebook, Salah tracker, encrypted backups, content moderation and rate limits in the compiled React app.
4. Require qualified Islamic/source review before enabling official timings, hadith answers or local events. Approve the timetable provider and published sources in writing; do not imply mosque endorsement before consent.
5. Complete safeguarding, threat modeling, penetration testing, GDPR/privacy retention and accessibility review; only then consider a limited supervised pilot.

**Release decision: NOT approved for public launch.**
