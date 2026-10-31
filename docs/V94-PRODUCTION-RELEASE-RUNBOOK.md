# Zakaria AI v94 — Production launch runbook (NO production approval)

## Before touching a real account

This is a community Islamic learning aid, not a scholar or official timetable. Obtain mosque approval for branding and verified local information; appoint a qualified scholar/editor, privacy reviewer and safeguarding reviewer. Never paste live keys, user chats, or database exports into a support chat or ZIP. Use synthetic data for tests.

## Stage 1 — Build from reviewed source in a NETWORK-ENABLED dev runner

```sh
node --version                   # Node 22.12+, 24, or 26+
npm run setup:deps              # lockfile-preserving install, no secret files
npm run verify:release-config   # source/security deployment contracts
npm run verify:offline          # long repeated numeric stress + named suites
npm run syntax:scan
npm run scan:secrets
npm test -- --reporter=dot      # actual Vitest tests (must be green)
npm run typecheck               # full semantic TS check (must be green)
npm run build                   # creates compiled dist/ (must succeed)
npm run verify:dist             # inspects compiled JS/CSS; MUST be green
npm run smoke:browser           # actual compiled React app in Chromium
```

If any step fails, STOP. The standalone HTML demo is not a replacement for the real React app. Do not re-label unexecuted tests as passed or reduce quality gates to push progress percentages.

## Stage 2 — Disposable Supabase/PostgreSQL review

Use a disposable PostgreSQL 16 database, never an existing live user's database, and the exact scripts described in `scripts/test-postgres-migrations.sh`. Set `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1` only after confirming the target is disposable. Apply all migrations; inspect RLS isolation for conversations, profiles, archive, reviewer queue and rate-limit tables with multiple non-privileged accounts. Never disable RLS to make tests pass.

## Stage 3 — Private deployment and end-to-end security

Configure Supabase functions/secrets through the target platform. Server-only keys (`ZAKARIA_AI_PROVIDER_KEY`, model setting, Supabase service-role key) must NEVER be assigned to VITE_ variables. Configure the browser exclusively with public Supabase anon/publishable key. Confirm the production gateway's IP forwarding rules before enabling `ZAKARIA_TRUST_PROXY_IP_HEADERS=true`; do not trust arbitrary spoofable IP headers. The chat must fail closed if anonymous client identification or DB-backed rate limiting is unavailable.

Use a **private HTTPS staging domain** with host-level CSP/no-store/HTTPS headers equivalent to `public/_headers`. After deploying the compiled bundle, run:

```sh
ZAKARIA_STAGING_URL='https://YOUR-PRIVATE-STAGING-HOST' npm run verify:staging
```

Confirm real login/logout, opt-in chat history, private-message blocking, session isolation, password recovery, profile deletion, request cancellation, rate limits, source failure behaviour, zero private text in logs, proper cache policy, missing asset behaviour, and PWA offline behaviour. Independently verify Qur'an reference/translation display, hadith grading provenance, local prayer times and every community event. No real-user test data without appropriate informed consent.

## Stage 4 — Independent signoff required

- **Privacy and safeguarding**: independent review of handling for adults/minors, retention/export/delete, disclosure privacy heuristics and crisis/abuse responses.
- **Islamic quality**: named qualified scholars approve answer limits, sources, citation examples, sect/fiqh nuance, and mandatory escalation decisions. Verify verified local data directly with the mosque.
- **Infrastructure**: documented threat model, abuse test, secrets rotation, availability monitors, backup-and-recovery exercise, DNS/TLS and incident-response plan.
- **Ownership**: permission to use the mosque's name/logo and to publish any timetable or endorsement.

Only a human owner can sign off once all real deployment and subject-matter evidence exists. Do not infer a successful production launch from a numerical percentage or offline assertion count.
