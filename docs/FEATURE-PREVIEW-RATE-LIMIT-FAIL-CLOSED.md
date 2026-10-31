# Feature preview — rate-limit boundary fails closed

Date: 24 October 2026

## Before the change

The Edge Function already rejected requests when a trusted client identifier or database-backed rate limiter was unavailable. However, the source-level privacy suite did not explicitly lock down the ordering of these checks relative to request-body parsing and the provider call. That left a security-critical sequencing assumption less visible during future edits. The Edge Function's header comment also described old Qur'an lookup behaviour even though explicit-reference lookup now returns HTTP 424 when retrieval fails.

## Intended behaviour

- If the deployment has not verified trusted proxy headers, or keyed hashing cannot produce a client identifier, return HTTP 503 before reading or parsing the request body.
- Apply the shared database rate limit before parsing user content or calling Groq.
- Never log the user's message/history as part of this path.
- Keep source comments aligned with the implemented fail-closed Qur'an behaviour.

## After the change

Two regression assertions now check the ordering in `scripts/smoke-rate-limit-privacy.mjs`: the missing-identifier guard must precede the body reader and return 503, and the rate-limit call must precede body parsing and the Groq provider call. The test also guards against straightforward message/history/content logging statements. The Edge Function's introductory Qur'an notes now accurately say that explicit-reference retrieval failure returns HTTP 424 rather than falling through to model-generated verse text.

## Verification status

- Rate-limit privacy/source regression suite: **13/13 passed**.
- The full dependency-free suite passed **339/339 assertions across 19 suites**; the TypeScript/TSX syntax scan passed for **73 files with zero syntax diagnostics**; the heuristic secret scan passed.
- These are source-level checks, not proof of deployed gateway-header trust, live Supabase RPC behaviour, or provider behaviour. Do not enable `ZAKARIA_TRUST_PROXY_IP_HEADERS=true` until the actual deployment's header chain is verified in a non-production environment.
