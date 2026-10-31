# Zakaria AI v70 — staging & independent-review checklist

This document is for an experienced maintainer or authorised community reviewer. Do not use production personal data during testing.

## 1. On a network-enabled development machine

- [ ] Use Node 22 and a clean checkout/unzipped v70 folder.
- [ ] Run `npm ci` (with working access to npm's registry).
- [ ] Run `npm run verify:offline`, `npm run syntax:scan` and `npm run scan:secrets`.
- [ ] Run `npm run typecheck`, `npm test -- --reporter=dot`, and `npm run build`.
- [ ] Run `npm run smoke:browser` against the newly compiled `dist/` bundle. Stop on any nonzero exit.
- [ ] Test mobile/desktop with slow connections and keyboard/screen-reader support, English and Urdu IME composition.

## 2. In a separate, disposable database

- [ ] Provision an EMPTY Postgres 16-compatible test instance, NEVER your real mosque database.
- [ ] Review the full `supabase/migrations` sequence and run the disposable SQL/RLS harness; database test runner requires `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1` and a test-name `PGDATABASE`.
- [ ] Verify active reviewer can view proposals and append private editorial suggestions; inactive reviewer/submitter cannot.
- [ ] Verify a reviewer cannot edit/decide their own report, forge server timestamps, bypass 8 submissions/hour by backdating, or exceed 50 edits/decisions per proposal.
- [ ] Verify deleting a reviewer anonymises historic edits and never publishes proposed wording.
- [ ] Verify sign-up, login, session expiry, recovery, saved chats, account deletion and all RLS isolation with dummy accounts.

## 3. Provider and live local source verification

- [ ] Confirm which Zakaria site and timetable are currently authoritative with a named mosque representative. Older and newer public websites must not be treated as proof of endorsement.
- [ ] Verify the current date (Europe/London), both public timetable layouts, `Iqamah`, missing/asymmetric columns, stale content, redirects, and unreachable source fallback.
- [ ] Verify Qur'an API retrieved Arabic/English edition metadata, canonical verse references, source outages and explicit nonfabrication responses.
- [ ] Validate any Hadith API access and grading metadata with a qualified content reviewer; source URL alone is not authenticity evidence.
- [ ] Configure only public Supabase publishable/anon keys in frontend `VITE_*`; keep privileged service keys and provider tokens in server-only secrets.

## 4. Independent sign-off (must remain open until verified)

- [ ] At least one authorised Zakaria official verifies local facts and brand use.
- [ ] Independent qualified religious reviewer checks Deen content, citation use, fatwa referrals and safeguarding.
- [ ] Privacy/age-related consent controls, export/import and data retention receive legal/safeguarding review.
- [ ] Release owner verifies monitoring, rollback and incident-response plan.
- [ ] Record approval date, decision-maker and evidence before marking production readiness **100%**.

No checklist items were signed off merely because they are documented here.
