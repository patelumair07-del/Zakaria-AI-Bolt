# Zakaria AI v90 — Trust boundaries and bounded request handling

**Date:** 29 October 2026 · **Status:** development handoff; NOT approved for public launch.

## Project-plan estimates

- **Implementation:** 90.5% (v89 90.0%). This reflects concrete hardening, not a completed production build.
- **Production launch readiness:** 52.0% (unchanged). No previously missing real staging, full build, PostgreSQL RLS, or scholar/safeguarding approval gate passed here.
- Both figures are subjective estimates, not independent audits.

## Implementation changes

1. **Untrusted conversation history** — history is supplied by the browser and its `assistant` role cannot be authenticated. `buildGroqMessages` serialises it as a labelled, lower-priority JSON context message; no client-controlled prior turn receives a provider `system` or `assistant` role. Current turn remains the last user message. Untrusted history must never count as a verified religious source or mosque approval.
2. **External-source instruction isolation** — website text, source-reviewed summaries and the Qur'an English-translation API body are no longer appended to the provider **system** message. All go into a labelled lower-priority source-data message. The server-owned system prompt retains Islamic-only, citation, safety, and scholar-escalation instructions. Moving sources to user-priority data reduces high-authority prompt injection but cannot guarantee that a language model ignores all malicious source instructions.
3. **Bounded, timed JSON request reader** — added `_shared/bounded-json-request.ts` for streaming byte limits (128 KiB at the Edge handler), ten-second upload deadline, strict UTF-8, safer malformed Content-Length rejection and declared/actual length matching. A timeout returns HTTP 408; oversized uploads return 413; invalid data returns 400. No private chat body logging.
4. **Actual mocked-handler coverage** — updated `smoke-v88-mocked-edge-routing.mjs` to test provider roles, malicious Qur'an API and mosque-site text, malformed request framing and invalid UTF-8 through the real transpiled Edge handler. These are mocked upstream services, not a deployed Edge Function.
5. **Targeted stream tests** — `smoke-v90-bounded-http-request.mjs` covers fragmented uploads, timeout, UTF-8 faults, size enforcement and strict length handling.
6. CI's existing `verify:offline` stage automatically exercises both the new bounded upload test and expanded mocked-handler tests.

## Test evidence performed in this environment

| Verification | Result |
|---|---|
| Full dependency-free regression | **10,003,147 / 10,003,147 assertions; 104 suites** |
| Targeted HTTP stream unit tests | **26 / 26** |
| Actual Edge handler mocked-network tests | **107 / 107** (previously 84) |
| TypeScript/TSX syntax scan | **124 files** passed |
| Heuristic credential scan | Passed, with usual heuristic limitations |
| Focused `tsc` semantic check of new bounded reader | Passed with global TypeScript and isolated type roots |
| `npm ci --offline` | **BLOCKED**: missing cached `yallist@3.1.1` |
| Full React/Vite/Vitest project build | **NOT RUN**: dependencies unavailable |
| Disposable Postgres migrations/RLS | **NOT RUN**: `psql`/PostgreSQL not installed |
| Real private staging HTTP / Supabase / Groq integration | **NOT RUN**: no real services or staging URL configured |
| Independent religious, mosque-owner, safeguarding and data protection review | **NOT DONE** |

The 10 million assertions include large repeated synthetic matrices; they are not independent manual tests and do not verify Islamic truth or end-to-end live readiness.

## Next concrete steps for maintainer

1. From a network-enabled development runner, use `npm ci` with the committed lockfile, then `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist` and `npm run smoke:browser`.
2. Run `npm run test:migrations:postgres` against a **disposable** PostgreSQL database with the required explicit test opt-in. Never point it at production.
3. Deploy to private HTTPS staging and run `ZAKARIA_STAGING_URL=https://your-preview-host.example npm run verify:staging` plus a real authenticated end-to-end chat and verified source-provider test.
4. Validate production identity/rate-limit proxy configuration and API quotas; test prompt-injection cases using actual provider outputs, not only mocked outputs.
5. Arrange independent scholarly review of religious content, mosque permission for association or branding, safeguarding and privacy review. Keep the "independent, not official" label until explicit permission.

**No public launch or official mosque affiliation is claimed.**
