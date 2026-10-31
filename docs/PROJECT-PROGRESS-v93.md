# Zakaria AI v93 — History-sharing consent and privacy-by-default chat context

29 October 2026. This is an editable **source archive**. It is not a deployed, independently approved, or verified production website.

## Estimated milestones (not certification)

- **Implementation progress: 91.9%** (v92: 91.5%). Added a tested session-scoped opt-in for sharing previous chat turns, with consistent gating in scope classification and provider requests.
- **Verified production launch readiness: 52.0%** (unchanged). Live provider, real application build, RLS/PostgreSQL, third-party sources, private staging and independent religious/safeguarding/privacy approval remain incomplete or unverified.

## Changes in v93

1. `src/features/chat/chat-helpers.ts`: `selectSharedChatHistory` returns an empty array unless `includeHistory === true`, otherwise selects clean prior turns for normal questions or retries. It does not change displayed chat state and still excludes transient/error messages.
2. `src/features/chat/use-zakaria-chat.ts`: the consent state gates **both** browser scope-classification history and outbound provider history. First-time/returning users start with history sharing disabled.
3. `src/App.tsx`: owns a transient `includeChatHistory` React state defaulting to false; never saves it to localStorage. Disables it again when clearing chat, loading saved conversations, or switching accounts.
4. `src/components/ChatSection.tsx` and `src/styles/global.css`: accessible, controlled, disabled-while-loading checkbox labelled 'Send recent chat context with my next questions', with explanations of both states and a plain-language warning that opting in may transmit up to twenty older turns.
5. `src/components/PrivacyNotice.tsx`: updated disclosure covers consent, scope, irreversible previously sent requests and limits of the private-history heuristic.
6. `scripts/smoke-v93-chat-history-consent.mjs`: 37 checks including real runtime selection cases and mocked network request-body inspections for opt-out, opt-in, opt-out again, filtered private history, retry behavior, and frontend wiring.
7. Existing source contract tests were updated to accurately test the new consent behavior; v92 current-message blocking remains in place.

**User data handling limitation:** Opting out prevents *earlier* turns being selected for the normal server request; the *current* question may still reach the app server, Groq model, and possibly official-source retrieval as described in the notice. Opting out does not delete stored conversations, clear the currently visible chat, stop an already sent request or erase anything a provider previously received. Detecting identifiable information is heuristic and imperfect. Do not use real sensitive information in the prototype.

## Checks actually run in this environment

| Test | Result |
| --- | --- |
| v93 focused session-consent test | **37/37 passed** |
| v92 private send regression | **38/38 passed** |
| Complete dependency-free regression | **10,003,305 / 10,003,305 assertions, 107 suites passed** |
| TS/TSX syntax-only transpilation | **125/125 files passed** |
| Focused strict TypeScript semantic check of `src/features/chat/chat-helpers.ts` | **passed** |
| Heuristic secret/pattern scan | **passed** (not a full secrets audit) |
| `npm ci --offline` | **blocked**: npm cache contains zero entries; required packages absent (`ENOTCACHED`) |
| `npm run build` | **FAILED**: cannot resolve React, React JSX runtime, and other missing development modules; cannot evaluate full app compilation |
| Live PostgreSQL/migrations/RLS | **not tested**; `psql` unavailable |
| Real compiled React browser test | **not tested**: no valid `dist/` build |
| Real HTTPS staging, Groq, official mosque sources, independent religious/safeguarding/privacy review | **not tested / not approved** |

Most of the 10-million-count regression assertions are generated numeric/source-boundary tests, not 10 million independent Islamic fact checks, realistic user interactions, or production verification.

## Required readiness gates before public use

1. Use an environment with the required npm registry access; run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist`, and `npm run smoke:browser`. Investigate and resolve genuine source failures, not only missing modules.
2. Run the opted-in disposable PostgreSQL migration/RLS suite (`ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1`); test age controls, account isolation, deletion, and rate limiting with non-personal synthetic data.
3. Configure *private* HTTPS staging with Supabase and a restricted rate-limit proxy configuration; validate staging assets/CSP and perform live, privacy-safe chat/safeguarding/source-retrieval tests.
4. Obtain explicit permission to use Zakaria Masjid branding/official local data, qualified religious review of claims/citations, and operator privacy and safeguarding policies. Do not claim official endorsement.

**Release gate: BLOCKED. Do not deploy publicly.**
