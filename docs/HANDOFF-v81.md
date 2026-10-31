# Zakaria AI v81 — practical reviewer and deployment handoff

This remains an **independent** prototype and must not be described as officially operated or endorsed by any mosque. The AI is **not** an imam or scholar. Keep the Deen-only scope and the safeguarding exceptions.

## Editable reviewer workflow

1. Unzip the v81 package in a private workspace. Create a new Git branch rather than editing production source directly.
2. Report issues using the existing `REVIEW-FEEDBACK-TEMPLATE.md` and `REVIEWER-GUIDE.md`. A reviewer with repository access can propose code edits via a pull request; the app's content-review queue is for proposals, **not** unrestricted public publishing.
3. Before merging, require a maintained list of verified mosque sources, scholarly citation approval, security sign-off, and another person reviewing the change. Do not put keys or personal data in feedback.

## v81 functional acceptance (to run once the real app is built)

- [ ] Guest sees Salah tracker disabled. No key is written before explicit consent.
- [ ] After enabling, tick Fajr and Asr. Confirm five choices, day selector, 7-day London window, no invented prayer/Jumu'ah times, and plain-language caveats.
- [ ] Sign into account A; its empty record is separate from the guest record. Sign out. Sign into account B; it cannot view A's records. Switching back recovers A's own local entry. This is device-only, not cloud sync.
- [ ] After setting a password at least 12 characters long, encrypt and download a backup. Import with a wrong password must fail; correct password must prompt before overwriting. Exported files remain even after clearing browser records.
- [ ] Hide the browser tab or navigate away while an encrypted import is in progress; no sensitive archive or record may reappear on return. Repeat during a saved-chat archive unlock and while signing out.
- [ ] Delete local Salah records, confirm disabled state, reload, then confirm data stays cleared. Test storage errors/quota denial and the correct warning.
- [ ] Test accessible labels, keyboard-only input, screen readers, small displays, reduced-motion mode, Urdu/English navigation and data-saving behaviour.

## Real release gates (unmet)

1. Internet-enabled Node 22+ machine: `npm ci && npm run typecheck && npm test && npm run build && npm run verify:dist && npm run smoke:browser`.
2. Disposable PostgreSQL with `psql` and valid local test database: `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1 PGDATABASE=zakaria_test bash scripts/test-postgres-migrations.sh`; review every SQL change first. Never use this script on production.
3. Private HTTPS staging site with Supabase secrets installed server-side and public Vite settings only for publishable values: run `ZAKARIA_STAGING_URL=https://<staging-host> npm run verify:staging` and separately exercise real signup, RLS, moderation, chat and timetable endpoints.
4. Independent local Islamic review of every local fact and source; safeguarding/privacy and accessibility assessment; written consent before implying mosque affiliation.

**Blocking decision:** no production or public pilot approved from this package alone.
