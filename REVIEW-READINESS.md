# Zakaria AI v71 — current review and release readiness

**27 October 2026 — NOT READY for public deployment, real personal data, or final technical/religious sign-off.** This page supersedes the older v55 checkpoint and historical continuation reports.

Zakaria AI is an independent Deen-learning and community information prototype. It is **not** an official Zakaria Masjid service, Imam, Mufti or scholarly authority. No local timetable or event should appear without live, current, verified source data.

## Executed evidence in the v71 working environment

- `node scripts/verify-offline.mjs`: **10,001,478/10,001,478 dependency-free assertions across 75 suites passed**, including millions of repeated/generated property cases, not millions of independent verified religious answers.
- A focused strict TypeScript check on the altered pure modules passed. The whole React application **has not** passed semantic typechecking.
- `node scripts/syntax-scan.mjs`: syntax-only TypeScript/TSX transpilation passed. This is not a production build.
- `node scripts/scan-handoff-secrets.mjs`: a heuristic secret-pattern scan passed, not a formal credential audit.
- New 20-chat database quota trigger, browser account isolation, cross-tab sign-out handling, private saved-chat JSON export, and safer REST transport have source- and mocked behavioural checks. Qur’an API responses are now size-bounded and refuse redirects and cookies. The local prayer-time fallback distinguishes educational explanations from requests for current timings. The server-side safeguarding classifier key is restricted to the expected Groq endpoint with redirected requests refused and response bodies capped. The timetable UI rejects oversized JSON and URL-embedded credentials. The server-side Groq API request now rejects redirects and caps response-body reads through its complete timeout, verified by local mocked response tests. Urdu-script and Roman Urdu prayer-time questions now receive fixed, non-generative source-unavailable responses. Offline service-worker caching is narrowed to app assets rather than arbitrary same-origin media. Current Zakaria prayer-time questions fail closed if no date-matched official timetable passed validation. **The new migration has not been executed in PostgreSQL.**

## Blocked and still mandatory before release

1. **Locked dependency install, Vitest, full TypeScript check and Vite production build:** npm offline cache is missing dependencies and registry access is unavailable here. `npm run build` fails before Vite. Do not treat any source-level checks as a passing build.
2. **Real compiled-app Chromium/mobile/accessibility tests:** `npm run smoke:browser` correctly refuses to run without `dist/`; the standalone HTML preview cannot replace the real React app.
3. **Database and identity:** apply all migrations to a disposable PostgreSQL 16/Supabase staging environment, run RLS/migration tests, then validate actual Auth, password recovery, quota concurrency, cross-account isolation, reviewer access, deletion and rate limits using dummy accounts. Never run destructive tests against production.
4. **Server-side under-13 registration restriction:** The client now pauses under-13 signup; Supabase Auth direct signups can bypass client validation unless an appropriate server-side gate is independently configured, reviewed and tested. No real children's accounts before safeguarding/privacy review.
5. **Sources and providers:** verify current official Zakaria timetable and notices against the live primary source, provider/Edge Function responses, Qur'an/hadith provenance, live access/terms and fail-closed unavailable states.
6. **Operator/religious approvals:** independent qualified Islamic content review, an authorised Zakaria representative's verification of mosque information, safeguarding/privacy/security approval, named owner, monitoring, backups, incident plan, domain, budget and rollback agreement.

## Privacy and age-category disclosure

The prototype collects an age input in the account form to select one of six age categories, but stores only the derived category (not exact age); gender is not collected. **Under-13 account signup is paused in the app client.** Guest and signed-in study notebooks are stored separately in this browser, but remain unencrypted and readable to anyone with access to the browser profile. The account's Supabase session tokens are also stored in browser localStorage and remain an important security-review risk. The JSON chat export is a private file; it is not encrypted and must be stored carefully. A reviewer must decide whether collecting and retaining the category is necessary and proportionate.

## What this version is for

The source package is suitable for **developer/staging review**, not for a public mosque launch. Reviewers may propose private editorial corrections; those drafts never publish automatically or authorise a religious ruling. See `docs/PROJECT-PROGRESS-v71.md`, `docs/STAGING-CHECKLIST-v71.md` and the verified test log accompanying this package.
