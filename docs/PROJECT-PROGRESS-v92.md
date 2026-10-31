# Zakaria AI v92 — Local no-network privacy refusal

**29 October 2026 — Full editable development source. Not a deployable or mosque-approved service.**

## Estimated status (developer estimates, not externally certified)

- **Implementation progress: 91.5%** (v91: 91.0%). Additional browser-side defense in depth for current-message privacy and improved tests.
- **Verified production launch readiness: 52.0%** (v91: 52.0%). No full build, live database/permission test, private staging, religious/safeguarding or privacy approval has passed.

## Actual source changes

1. `src/components/ChatSection.tsx`: removed “Send anyway” bypass for detected private input, retained an accessible “Review and edit question” control, and updated the visible data-flow reminder.
2. `src/features/chat/privacy-preflight.ts`: revised the warning to describe blocked submission, without echoing matched details or falsely promising full detection.
3. `src/features/chat/use-zakaria-chat.ts`: added a separate local gate that refuses recognised private messages **before creating user/transcript or loading-state entries and before invoking the provider**, even if the chat UI was bypassed by an example, import, or programmatic caller. The refusal is fixed and non-model. Immediate local safeguarding responses are preserved; when a safeguarding message contains recognised private details, the hook omits the raw text from the visible transcript.
4. `src/zakaria-ai/provider/live.ts`: added an independent current-message guard **before Edge configuration or HTTP fetch**. This prevents recognised private text from being sent even when a caller bypasses both the UI and hook. It also returns a fixed refusal while the AI provider is unconfigured. Existing client-side history filtering and server-side checks remain.
5. `src/components/PrivacyNotice.tsx`: distinguishes the ordinary client flow (blocked locally) from adversarial or third-party direct calls to the Edge endpoint (rejected at server, but necessarily reach that server first).
6. `scripts/smoke-v92-private-send-block.mjs`: 38 behavioral/contract checks, including an injected fetch that must not run for five synthetic types of flagged private content, normal Deen-question network behavior, history omission, no-config refusal, and source-code routing boundaries.
7. `scripts/smoke-v87-chat-trust.mjs`: updated the prior assertions to expect no user bypass. `scripts/verify-offline.mjs` and `package.json` include the new suite.

## Verification evidence in this environment

| Check | Result |
| --- | --- |
| New v92 private-current-message tests | **38/38 passed** (mock HTTP fetch, no live provider) |
| v91 shared privacy tests | **60/60 passed** |
| v87 trust/privacy tests | **188/188 passed** |
| Full dependency-free regression suite | **10,003,268 / 10,003,268 assertions across 106 suites passed** |
| All TypeScript/TSX files, syntax-only transpilation | **125 passed** |
| Shared privacy + browser-preflight focused `tsc` semantic check | **passed** with empty external type roots |
| Heuristic secret/file scan | **passed**, not a secret audit |
| `npm ci` restore | **incomplete/timed out** while fetching packages; no working dependency tree |
| `npm run build` | **FAILED**: missing React and other package type definitions; no production bundle |
| Real React UI / browser interaction | **NOT TESTED** |
| Supabase migrations/RLS against disposable PostgreSQL | **NOT TESTED** |
| Live Groq/official sources, private HTTPS staging | **NOT TESTED** |
| Independent Islamic, safeguarding, branding, and privacy review | **NOT COMPLETED** |

Most regression assertions are repeated synthetically generated reference/provenance cases. The large total is not 10 million independent Islamic facts, real users, or production-level integration tests.

## Key privacy limitation

The recogniser intentionally only detects certain credentials, email addresses, UK mobile numbers and Luhn-valid card-like numbers. Names, addresses, international numbers, medical details, family disclosures, user-invented secrets, image contents and other private information can evade it. The client is not a security boundary against malicious clients. Text sent directly to the Edge function still reaches the app server, which refuses only recognised patterns before external provider/source calls; IP-based request-protection data can be processed at the server. No claim of GDPR compliance or full privacy protection is made.

## Priorities for a real readiness increase

1. On a trusted runner with npm registry access, `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist`, and `npm run smoke:browser`.
2. Test all database migrations and row-level security against a **disposable** PostgreSQL instance with explicit testing opt-in; inspect account deletion, rate limiting and permissions.
3. Configure a **private** test deployment. Verify live Groq failure handling, trusted proxy IP headers, rate limits, sourced Qur'an/hadith responses, privacy warning UI and consent/a11y behavior with synthetic data.
4. Obtain mosque branding/official information permissions and a qualified scholarly review; approve legal data-protection, safeguarding, and retention policies before involving real users.

**Do not launch publicly or treat it as official mosque guidance.**
