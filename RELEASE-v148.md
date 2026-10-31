# Zakaria AI v148 — real deployed staging truth and fixed scope readiness

## Live backend inspection (31 October 2026)

I compared the **deployed** `zakaria-ai-chat-staging` Edge Function source with the GitHub v147 source using the connected Supabase/GitHub tools.

- It is **ACTIVE**, version 1, with `verify_jwt=true`.
- **All 16 shared modules match the branch exactly.**
- The deployed main chat handler is **not identical** to the GitHub source: two staging-specific substitutions intentionally disable AI provider traffic:
  - `const classifierEnabled = false;` (optional paid safeguarding classifier disabled).
  - `const classifierKey = "";` and `const providerKey = "";` (the live Groq provider remains disabled irrespective of configured server secrets).
- As deployed, this function **cannot satisfy a live Groq-backed Deen-answer canary**. The published frontend and official domain have not been deployed. Do not misrepresent GitHub mock/suite success as evidence of live AI.

This staging-only behaviour is a safety precaution while approvals, safe rate limiting and model budgets are unresolved. Do **not** enable Groq in staging merely to make a test pass.

## New in v148

- `npm run verify:v148-staging-scope`: deliberately opt-in, **one fixed non-Islamic question** sent to the deployed *provider-disabled* staging function after the v147 JWT/CORS OPTIONS+GET checks.
- `npm run smoke:v148-staging-scope`: **21 mocked** security/transport regressions (no external API, database, or Groq use), also in `npm run verify:offline` and CI.
- `ZAKARIA_STAGING_SCOPE_PROBE_APPROVED=1` is a new **second approval** beyond the v147 `ZAKARIA_STAGING_ZERO_SPEND_APPROVED=1`, pinned project URL/ref, public legacy anon JWT and exact approved private browser Origin. Defaults are off.
- A **503** on the fixed POST is reported as potentially unavailable trusted IP/rate-limit protection; **429** is reported as a rate limit. They are blockers, not grounds to disable protections.
- The hard-coded off-topic string and empty history are the **only** POST body. One request may consume Supabase function and database resources; it is not zero infrastructure cost. Its expected outcome (`mode: "scope-blocked"`) is served before provider work in the inspected staging source.
- The scope probe does not submit user data, paid model requests, Qur'an lookups or hadith lookups. If the Edge Function source changes, the operator must re-review its safe off-topic path before using it.

**No live v148 probe was executed.** No site was published, no Supabase function was changed, no AI provider was enabled, and no paid canary was run.

## Launch sequence

1. Green real build / browser / RLS tests — **done for v147; v148 CI must separately pass**.
2. Private-site hosting and exact authorized browser Origin — **not yet verified live**.
3. Run v147 approved OPTIONS+GET and v148 fixed scope probe on the correct staging project — **not run**.
4. Review whether the ingress gateway overwrites rate-limit IP headers and check the database-backed limiter. **Never trust the first element of user-set X-Forwarded-For chains.**
5. Only with a separate constrained provider budget and owner approval, deploy an explicitly reviewed candidate that can call Groq. Run a genuine Islamic answer/citation audit and safe scope test.
6. Recheck privacy/delete flows, mobile behavior, official mosque facts and content review, then publish a private beta. Public release only afterward.

Supabase gateway and credentials: https://supabase.com/docs/guides/functions/auth-headers

Important: this is a private beta **engineering checkpoint**, not a statement of mosque endorsement or scholarly approval.
