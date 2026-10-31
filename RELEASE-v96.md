# Zakaria AI v96 — privacy regressions and opt-in staging guard
29 October 2026

**SOURCE-ONLY DEV / REVIEW PACKAGE. NOT A HOSTED LIVE APP. NOT APPROVED FOR PUBLIC LAUNCH OR MOSQUE ENDORSEMENT.**

## Changes from v95

- Shared browser/Edge privacy detector recognises additional *synthetic* credential formats: one-time codes, OTP/verification codes, refresh tokens, client secrets, GitHub personal tokens, Slack-style tokens, and encrypted private-key boundaries. This remains a limited heuristic; it does not promise comprehensive sensitive-data detection.
- `scripts/privacy-v96-fixtures.mjs` defines 500 distinct synthetic examples: 100 credentials, 100 email addresses, 100 reserved-format UK mobile examples, 100 Luhn-valid synthetic test cards, 100 harmless Islamic-learning questions.
- `scripts/smoke-v96-privacy-500.mjs` checks all 500 examples against client/server detection, recognised private history pruning, and a mocked network: 400 flagged messages blocked before fetch; 100 benign messages passed to mocked fetch. No real user data or provider requests.
- `scripts/stress-v96-privacy-5m.mjs` runs 10,000 deterministic carrier variations per example: 5,000,000 executed flags assertions. Carrier variations reuse grammar and do not constitute 5 million independently designed audits.
- Added regression scripts to `package.json`; the 500-example suite and 5-million check runner are included in `verify:offline`, and the 500-example smoke is run in CI before npm dependency setup.
- The deployed Chromium DOM check now requires an unchecked, labelled chat-history opt-in control and the “Off by default” disclosure, rather than certifying just a mounted chat interface. Synthetic release-gate tests include failure cases for missing, default-on, and undisclosed consent controls.

## Evidence / run instructions

- `npm run verify:offline`: **252/252 offline suites; 105,004,402/105,004,402 executed assertions** (112 runner processes). This includes pre-existing 90-million numerical repetitions and 5-million privacy variations. Not a quintillion.
- `npm run smoke:v96-privacy-500`: **500/500** synthetic scenarios pass.
- `npm run stress:v96-privacy-5m`: **5,000,000/5,000,000** generated regression checks pass.
- `node scripts/smoke-v95-release-browser-gate.mjs`: **19/19** synthetic release-browser-gate checks pass, including 3 new consent controls.
- `node scripts/smoke-v95-provider-canary.mjs`: **18/18** synthetic checks pass (no live provider request).
- `npm run verify:release-config`: **18/18** source-only config contracts pass.
- `npm run syntax:scan`: **125/125** TS/TSX files transpile for syntax ONLY (not semantic type checking).
- `npm run scan:secrets`: passes a limited heuristic secret-pattern scan. All sample data are invented; fixtures contain no live keys.

## Blockers — do not misreport as passes

- `npm ci --offline` fails with `ENOTCACHED`, as dependencies are not present. No compiled production build or full npm Vitest/typecheck/browser journey has passed here.
- No live staging app URL, Supabase project, Edge Function service credentials or real PostgreSQL server supplied. Neither staging integration, live model replies nor database migration/RLS are verified.
- Scholarly review of Qur'an/hadith citations, safeguarding review, local mosque data verification, privacy policy/retention review and branding permission remain outstanding.
- One quintillion suites or tests **were not run**: that would not be a credible measure of security, quality or launch readiness.

## Planning estimates (subjective, non-operational)

- Implementation: **93.5%** (v95 93.1%) because new privacy cases and deployed consent gate were added.
- Production launch readiness: **54.0% unchanged** (v95 54.0%). No actual build, deployed server, database/RLS or scholarly review was cleared. Stronger *gates* do not mean those gates passed in production.

## Next best steps

1. On a machine with authenticated npm registry connectivity, run `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, `npm run verify:dist` and the Chromium built-app smoke; attach actual logs to the release decision.
2. Use a throwaway Postgres 16/Supabase staging project and run migrations/RLS, isolated auth, rate-limit and data-retention tests. Avoid using real user data.
3. Trigger the opt-in CI staging workflow against the actual HTTPS hosted app; pass HTTP/headers, compiled UI + history-consent gate, then the live provider canary; do not infer a green run from the test harness alone.
4. Obtain qualified community/scholar review for religious claims and official mosque-content provenance; obtain policy and branding approvals before public release.
