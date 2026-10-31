# Zakaria AI v147 — honest deployed browser CORS preflight

## Why

Current connected Supabase only has `zakaria-ai-chat-staging` deployed for chat, with `verify_jwt=true` (read-only connector observation on 2026-10-31). The pre-v147 `scripts/check-staging-chat-cors.mjs` instead tested `zakaria-ai-chat`, a different, currently undeployed slug. It also put a public API key into the OPTIONS request, unlike a real browser preflight.

A green mocked UI build is not proof that browsers can successfully reach the deployed staging service. Preflight failure can block the browser even if a direct curl/Node POST with a legacy anon JWT succeeds.

## Changes

- Pin the zero-spend CORS probe to the deployed `/functions/v1/zakaria-ai-chat-staging` function.
- Simulate a **real credential-free browser preflight**: OPTIONS with `Origin`, requested POST method and requested `content-type,authorization,apikey` header names; no actual `apikey`, bearer, cookie, body, user message, Groq token or POST.
- Assert exact allowlisted origin, `Vary: Origin`, POST permission and explicit permission for all three requested headers.
- Assert untrusted origin gets HTTP 403 without allow-origin, not a wildcard or reflection.
- Expand existing mocked v98 regression assertions **without changing their assertion count**, preserving inherited offline test accounting.

## Safety and release status

No Supabase deployment, Edge Function changes, migrations, provider invocation, DNS changes, API secret updates or user data reads. This PR is code/test-only.

**Important:** The deployed JWT verification gateway may return a 401/403 to credential-free OPTIONS. If it does, that is a genuine **launch blocker**, not an excuse to fake an Authorization header on browser preflight. Any later auth-policy change needs a separate security review: database-backed rate limits, trusted gateway client identity, origin allowlist, provider budgets and public abuse resistance. CORS by itself does not protect an anonymous paid AI endpoint.

The mosque's currently published official pages remain unendorsed retrieval sources; citations, timetables and events must be independently checked before public launch. Successful CI does not prove live model answers or mosque approval.

Verification to request: `npm run smoke:v98-staging-cors`, `npm run verify:offline`, Vitest, TypeScript, real React/Chromium builds, and the existing PostgreSQL job. Only run the **real** OPTIONS preflight as a separately approved private staging check, not a paid provider canary.

References:
- https://supabase.com/docs/guides/functions/cors
- https://supabase.com/docs/guides/functions/function-configuration
- https://supabase.com/docs/guides/functions/auth-headers
