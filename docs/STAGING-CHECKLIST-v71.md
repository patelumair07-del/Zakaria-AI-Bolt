# v71 staging and human-review checklist

All items below must be recorded with an actual executor, environment, timestamp and result. Do not mark green based only on source or mocked checks.

- [ ] On a network-enabled machine, run `npm ci`, `npm test -- --reporter=dot`, `npm run typecheck`, `npm run build`, `npm run smoke:browser`; preserve logs and fix failures.
- [ ] Run keyboard, screen-reader, mobile narrow-width, Urdu/RTL, offline and slow-connection checks on **compiled React app**, not static HTML preview.
- [ ] In disposable PostgreSQL 16 staging, apply every migration and run `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1 npm run test:migrations:postgres`; verify 20-chat quota even with concurrent inserts, RLS, reviewer history immutability, backdated submission limits and deletion cascades.
- [ ] Configure genuine Supabase Auth staging, test sign in/out, refresh/recovery, two-account isolation, cross-tab switch, private notes separation, private chat backup export, and account deletion with dummy identities.
- [ ] Deploy and test a **server-side under-13 signup restriction** and independently reviewed age/guardian safeguards before any public registration or real children’s accounts.
- [ ] Test real Edge-function AI responses, bad provider statuses, rate limits, temporary outages and false citations without entering real personal data.
- [ ] Verify current Zakaria timetable, Jumu'ah data, events and published community alerts from official approved sources with source date; fail closed if not current.
- [ ] Independently review Qur'an/hadith content and the Deen-only scope with qualified scholars. A reviewer editorial draft is not approval or publication.
- [ ] Obtain operator permission for mosque name/media, privacy/legal/safeguarding review, domain/hosting budget, monitoring, rollback and incident-response sign-off.
