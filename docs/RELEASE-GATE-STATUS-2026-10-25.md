# Release gate status — 25 October 2026

## Current outcome

The dependency-free source and mocked-integration checks pass, but this working copy is **not release-ready**. The complete TypeScript typecheck, Vitest suite, production build, browser tests, live-source checks, and staging Supabase verification have not all passed.

## Dependency installation blocker

A fresh install was attempted from this project directory with:

```sh
npm ci --no-audit --no-fund
```

It timed out. The npm debug log recorded repeated registry requests failing with `EAI_AGAIN` for `https://registry.npmjs.org/...`, which indicates the environment could not resolve/reach the npm registry at the time. The working tree currently has a partial `node_modules` directory left by failed install attempts, but the required executable links and package payloads are missing; the local npm cache cannot complete an offline install. This is an environment/network blocker; it is not evidence that the lockfile or application build is valid or invalid.

Do not delete or regenerate `package-lock.json` as a workaround. On a machine with working access to the npm registry, run:

```sh
npm ci
npm run verify:offline
npm run syntax:scan
npm run scan:secrets
npm run typecheck
npm test
npm run build
```

If these pass, continue with browser tests and migrations against a disposable local PostgreSQL/Supabase test project only. Never point migration tests at production. Record each command's exit code and logs; do not mark the release gate complete based only on source-level smoke checks.

## Latest checks from this environment

- `node --experimental-strip-types scripts/verify-offline.mjs`: **555/555 assertions across 29 suites passed**.
- `node scripts/syntax-scan.mjs`: **84 TypeScript/TSX files, zero syntax diagnostics**. This is not semantic typechecking.
- `node scripts/scan-handoff-secrets.mjs`: heuristic scan passed; it cannot prove every secret or personal datum is absent.
- `npm ci --no-audit --no-fund`: **timed out**, with `EAI_AGAIN` registry failures in the npm log.
- `npm test`, `npm run typecheck`, and `npm run build`: **not validated in this run** because dependencies could not be installed.

## Safeguarding release blocker

The deterministic safeguarding detector is a first layer, not a complete classifier or a monitored reporting channel. Before public release, a named Zakaria Masjid safeguarding lead must review response wording and test cases, including indirect disclosures, children, follow-up turns, false positives, and educational questions. Confirm local escalation arrangements directly with the masjid; do not imply that the app contacts staff or authorities.

## Safeguarding regression update — 25 October 2026

- Added regression coverage for a brother threatening harm if the user refuses marriage, disclosures about touching by a teacher/imam/tutor, and short acknowledgements after a recent safeguarding disclosure.
- Acknowledgements such as “ok thanks” now receive a brief, kind response only when recent conversation history contains a safeguarding disclosure; without that context, this helper returns no safeguarding response.
- Removed the hard-coded out-of-hours forced-marriage number from the bot's fixed response. The live GOV.UK page currently lists 020 7008 5000, while separate government practice guidance lists 020 7008 1500 for the Global Response Centre. The response now directs users to the live GOV.UK page for current contact options and retains 999 for immediate danger. Do not hard-code either disputed number until the relevant service confirms the correct route for people in the UK.
- `node --experimental-strip-types scripts/verify-offline.mjs`: **584/584 assertions across 29 suites passed**.
- `node scripts/syntax-scan.mjs`: **84 TypeScript/TSX files, zero syntax diagnostics**.
- `node scripts/scan-handoff-secrets.mjs`: heuristic scan passed.
- `tsc -b --noEmit` was attempted using the globally available TypeScript, but failed because project type definitions/dependencies are missing (`react`, `react-dom`, `chai`, and others). This is not a valid full typecheck result.
- Full release remains blocked until a network-enabled environment can run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`, followed by browser and staging checks.

## Release-gate retry — follow-up session

- Re-ran `npm run typecheck`: blocked with TS2688 missing type definitions including `react`, `react-dom`, `chai`, and Babel-related packages.
- Re-ran `npm test`: blocked because `vitest` is not installed (`vitest: not found`).
- Re-ran `npm run build`: blocked at TypeScript project build by the same missing type definitions.
- Re-ran `node scripts/verify-offline.mjs`: **584/584 assertions across 29 suites passed**.
- Re-ran `node scripts/syntax-scan.mjs`: **84 TypeScript/TSX files transpiled with zero syntax diagnostics**.
- Re-ran `node scripts/scan-handoff-secrets.mjs`: heuristic scan passed.
- Retried `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=15000`; the command timed out in this environment. Dependency restoration is still blocked; no claim is made that the production build or Vitest suite passed.
- Repackaged source as `Zakaria-AI-Bolt-v12-verified-source.zip`: 217 entries, 408,781 bytes, ZIP integrity passed, includes safeguarding regression suite and release-gate report, excludes `node_modules`, `.git`, `dist`, and coverage outputs.

Next action remains to run `npm ci` and all full gates on a network-enabled machine. Do not implement the visitor guide, human-contact page, or trustee kill switch until the build/test gate is green; prepare committee-approved content and acceptance criteria in parallel if needed.

## Latest recheck — safeguarding expansion — 25 October 2026

- The safeguarding test suite now contains **72 scenarios / 250 assertions**. The aggregate offline verifier passes **702/702 assertions across 29 suites**.
- Syntax scan passes with **84 TypeScript/TSX files and zero syntax diagnostics**. Heuristic secret scan passes.
- The current local `node_modules` folder is incomplete, rather than a usable install: `node_modules/.bin/tsc` and `node_modules/.bin/vitest` are missing. `npm run typecheck` fails on missing type definitions, `npm test` reports Vitest missing, and `npm run build` fails at TypeScript before Vite can run.
- These failures remain environment/dependency blockers and are not evidence of a green build. On a network-enabled machine, restore the lockfile-defined dependencies with `npm ci`, then rerun the complete gates listed above.


## Safeguarding expansion — follow-up to v14 review

- Expanded the fixed regression set from 72 to **91 disclosure cases**, adding all 19 previously missed user-supplied messages as regression tests. Safeguarding smoke suite now passes **327/327 assertions**.
- Added a broad personal-context + risk-cue fallback, fixed general-support contact coverage (including National Domestic Abuse Helpline 0808 2000 247 in the afraid-to-go-home response), and expanded the neutral Islamic topic terms for khutbah/khutba and Qur’anic prophets, including Yusuf.
- Added an optional second-stage classification module for narrowly matched vague disclosures. It accepts one user message only, returns an allowlisted category label, and maps that to a fixed local response. It defaults off behind `ZAKARIA_AI_SAFEGUARDING_CLASSIFIER_ENABLED`; if disabled/unavailable/uncertain, it fails safe to fixed general support. The frontend strips chat history and age category for candidate requests.
- Added the privacy notice and private independent-review protocol. The local private-review runner suppresses message text and reports counts/IDs only; `.private-safeguarding/` is git-ignored. The lead should privately author at least 30 new holdout prompts.
- Still not verified: live Groq classifier behavior, Supabase Edge Function deployment, full Vitest, semantic typecheck, production build, browser end-to-end, production privacy/legal approval, and review by a named safeguarding lead. The 91 public regression prompts are not an independent certification of safety.

## Latest safeguarding follow-up — v15 code review — 25 October 2026

- The latest dependency-free gate passes **787/787 assertions across 29 suites**. Safeguarding regression coverage is **331 assertions across 91 scenarios**; Islamic topic scope 42/42; privacy notice 10/10; provider-envelope smoke checks 13/13.
- Syntax scan passes on **85 TypeScript/TSX files** with zero syntax diagnostics. Secret-hygiene scan passed, heuristic only.
- Fixed the browser response validator to accept Edge Function `safeguarding-review` and `scholar-escalation` modes; the browser maps these fixed responses to `demo` status instead of rejecting the envelope. Added matching Vitest unit tests, but they remain unexecuted here.
- The broad personal-risk fallback now exempts only exact neutral educational questions, not any message that merely begins with a generic educational phrase. Regression checks cover a personal disclosure appended to an educational lead-in.
- The no-shelter/unsafe-home response now offers the official GOV.UK council homelessness route and Shelter England’s 0808 800 4444 advice helpline (Monday–Friday, 8am–5pm), and clarifies that Shelter does not itself provide accommodation.
- Latest `npm ci` retry timed out; the npm debug log records `EAI_AGAIN` for registry package downloads. This runtime has a partial `node_modules` tree from failed attempts, but `node_modules/.bin/tsc`, `.bin/vitest`, and `.bin/vite` are absent. This is not a passing install.
- Still required on a network-enabled machine: `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, then browser/staging checks. Independent safeguarding-lead holdout tests, privacy approval, and production deployment checks remain release blockers.

## Product-development update — v16

- New UI and prompt feature: session-level Deen answer modes (clear answer, study together, prepare for a scholar). Server validates the enum; safeguarding candidate calls do not send the mode; scholar escalation occurs before the selected mode is assembled.
- New first-visit guide includes six expandable topics. It explicitly does **not** assert that Zakaria Masjid has particular parking, wudu, women's prayer, accessibility or timetable arrangements; those details need official confirmation.
- New offline source checks bring the aggregate to **810/810 assertions across 31 suites**. Syntax scan: **87 TS/TSX files with zero syntax diagnostics**. Secret scan passed heuristically.
- Fresh npm install attempt again timed out with `EAI_AGAIN` from `registry.npmjs.org`. Full typecheck, Vitest, build and browser tests remain unverified. See `docs/DEEN-LEARNING-MODES.md` and `docs/PRODUCT-DIFFERENTIATORS.md`.
