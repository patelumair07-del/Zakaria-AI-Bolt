# REDTEAM review — public AI and account-deletion boundaries

Review date: 2026-12-11
Reviewed base: `integration/launch-candidate-20261209`
Scope: static source review only. No live Supabase project, deployed gateway, provider account, or production data was accessed.

## Findings

### R1 — Public chat endpoint depends on deployment-specific IP-header trust

The chat function has `verify_jwt = false`. It intentionally permits requests without an `Origin` header for server-side probes, then relies on a shared rate-limit RPC before processing requests or spending provider quota. It requires `ZAKARIA_TRUST_PROXY_IP_HEADERS=true` and a canonical single IP in `X-Forwarded-For` or `X-Real-IP`; absent, malformed, or comma-separated values fail closed.

The code correctly documents that parsing does not authenticate proxy headers. The deployment must prove that the Supabase gateway overwrites the chosen header and that callers cannot supply their own trusted value. **Release blocker until verified against the actual deployed gateway.** Do not enable the trust flag based only on this source review.

### R2 — Browser origin policy is not authentication

The shared origin policy validates exact HTTPS origins and rejects malformed/wildcard configuration. Requests without an Origin header are allowed through that policy, but remain subject to the downstream checks. This is an intentional server-probe path, not an authentication boundary. Keep external gateway/IP controls and shared rate limiting enabled.

### R3 — Provider spend controls are fail-closed in reviewed path

The chat function reserves a database-backed per-client minute allowance and a separate global daily provider-call allowance. Missing configuration, RPC errors, malformed results, and timeouts deny provider execution. Local safety/source refusals occur before provider spend. The optional safeguarding classifier also reserves global quota before invocation.

### R4 — Prompt-injection separation is present

Client-supplied history is treated as unverified JSON context. Retrieved website/API material is passed as untrusted source data, not system instructions. Server-owned policy remains in the system message. The model output is checked for unsupported citations and unsafe scripture quotation wording before returning.

This is a defence-in-depth control, not a guarantee against all prompt injection or incorrect generated content.

### R5 — Account deletion has layered controls

The account-delete function requires JWT verification in Supabase config, verifies the bearer token with Supabase Auth, uses the authenticated user ID rather than a body-supplied ID, reserves an account-scoped attempt, requires explicit confirmation, and checks recent interactive login before deletion. The service-role key remains server-side in the function.

## Required verification before staging approval

- Confirm the deployed gateway overwrites the exact IP header used for rate limiting.
- Confirm `ZAKARIA_TRUST_PROXY_IP_HEADERS` is enabled only after that verification.
- Confirm `ZAKARIA_AI_ALLOWED_ORIGINS` contains only the exact staging origin(s) and no production origin unless separately approved.
- Confirm the shared rate-limit and daily provider-budget migrations exist and are applied in the isolated staging Supabase project.
- Run Edge Function integration tests, RLS/migration tests, browser tests, and negative tests with missing/malformed headers.
- Verify provider secrets are configured only in the staging Supabase project and are never exposed in Vite variables or Netlify build output.

## Limits

This was a static review of source files on the stated branch. It did not execute tests, inspect deployed secrets, verify gateway header behavior, run a penetration test, or certify release readiness. No production settings or data were changed.
