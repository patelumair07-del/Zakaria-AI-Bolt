# Zakaria AI v91 — Privacy guard for current messages and past context

**29 October 2026 — Development source handoff, NOT for production deployment.**

## Estimated progress

- **Implementation: 91.0%** (v90 90.5%). This is a subjective developer estimate, supported by a shared browser/Edge privacy boundary and behavioural tests.
- **Verified production launch readiness: 52.0%** (unchanged). No previously blocked production-build, live database, staging, provider, or scholarly gate passed.

## Functional changes

1. Created `supabase/functions/_shared/chat-privacy-guard.ts`, a pure browser/server recogniser for common explicitly supplied secrets, email addresses, UK mobile numbers and Luhn-valid payment-card-like digit strings. It does not return sensitive match text, profile users or transmit data.
2. `src/features/chat/privacy-preflight.ts` now uses **the same shared detection** as the Edge Function. It warns before submission; users can still deliberately press Send anyway, but the server will refuse recognised private inputs.
3. Edge handler `zakaria-ai-chat/index.ts` checks the current message **after immediate fixed safeguarding rules** and **before** any secondary classification, Qur'an/hadith source retrieval, mosque-source lookup or Groq call. Recognised private content returns a fixed `privacy-blocked` response without echoing the input or invoking upstream services. Incoming content still reaches the project's own Edge Function; do not claim otherwise.
4. Prior history is provided by a client and can originate in saved/imported conversations. `src/zakaria-ai/provider/live.ts` now **removes flagged historic turns before the browser sends the request**. The Edge Function independently repeats this omission before composing the model request, because a modified browser could bypass the UI.
5. The fixed `privacy-blocked` response is accepted by `response-validation.ts` and marked as a **non-generative** message by the live provider, not a sourced religious answer.
6. Updated the Privacy Notice and in-chat disclosure. These are still prototype notices, not legally or independently reviewed privacy policies.

## Testing evidence in this runtime

| Gate | Evidence |
|---|---|
| Full dependency-free suite | **10,003,230 / 10,003,230** assertions, **105 suites** passed |
| New shared privacy behavioural checks | **60/60**, including real browser-provider HTTP request serialization with mocked fetch |
| Expanded actual Edge handler mocked tests | **130/130**, including no-upstream handling for private current messages and sanitisation of previous turns |
| TS/TSX syntax scan | **125 files**, passed |
| Focused semantic TypeScript | `chat-privacy-guard.ts` and `privacy-preflight.ts` passed using globally installed TypeScript |
| Heuristic secret scan | Passed after test-fixture strings were constructed instead of appearing as hardcoded test-key literals |
| Locked npm dependencies / full build | **BLOCKED** — npm registry `EAI_AGAIN`; offline cache lacks `yallist@3.1.1` |
| Actual Supabase/Postgres RLS and live Groq | **NOT TESTED**; credentials and disposable database unavailable |
| Real compiled React browser test and private staging | **NOT TESTED**; no compiled bundle or staging URL |
| Expert Islamic knowledge, safeguarding, branding, legal/privacy review | **NOT COMPLETED** |

The multi-million assertion suite contains large repeated synthetic matrices. These are not independent doctrinal tests, nor evidence of source authenticity or live release readiness. Heuristic privacy checks cannot guarantee the absence of identifiers in a message (e.g., names, addresses, screenshots, private family or health information). **Do not enter real personal information or enable public deployment until proper data-protection review.**

## Next highest-priority work

1. On a development runner with npm registry access, `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist`, `npm run smoke:browser`.
2. Apply and test migrations/RLS against a **disposable** PostgreSQL database using `scripts/test-postgres-migrations.sh` with explicit disposable-test opt-in. Never use the production database for a migration test.
3. Configure a private HTTPS staging site and run live-provider/source and browser checks with test data only.
4. Arrange approved privacy notices and retention policy, qualified scholar review, safeguarding review and documented mosque permissions before any public-facing claim of association.

**Security boundary:** even if the app detects common credentials, it cannot prevent all accidental disclosures. The model still receives unflagged question text and any remaining safe-looking context. Users should avoid sharing private details.
