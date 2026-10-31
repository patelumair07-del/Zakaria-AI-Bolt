# v98 — Public paid-chat browser origin gate

The `zakaria-ai-chat` Edge Function is public (`verify_jwt=false`) because this
prototype supports guest visitors. This means CORS is **not authentication**.
Any non-browser client can send an HTTP request without an Origin header. Keep
real server-side rate limiting, provider spending limits, abuse monitoring,
request-size limits and a deployment-specific bot defense before public launch.

## Mandatory operator configuration

On each **private staging/production Supabase Edge Function project**, set the
`ZAKARIA_AI_ALLOWED_ORIGINS` server-side environment variable to a comma-separated
list of **exact canonical HTTPS origins** of the approved chat website(s).
Example only: `https://private-staging.example.org,https://chat.example.org`.
Do not include paths, a trailing slash, `*`, HTTP, usernames, query parameters,
or `null`. Missing/malformed configuration rejects all browser requests.
This is not a `VITE_` variable, not an API key and does not belong in the
frontend compiled bundle. Actual website and deployment domain names must be
approved by the maintainer; this repository does not claim to know them.

## Expected HTTP behaviour

- Approved `Origin`: 204 for OPTIONS and normal protected POST operation,
  with `Access-Control-Allow-Origin` equal to the **exact** incoming origin;
  `Vary: Origin` avoids cross-origin cache confusion.
- Disallowed/opaque `Origin`: 403 before any rate limit RPC or AI provider
  request, and no `Access-Control-Allow-Origin` header.
- No `Origin`: permit server-to-server probes to reach existing rate limits and
  safety checks, but supply no browser CORS permission. This is **not** a way to
  prevent scripted abuse.
- The public **timetable** endpoint remains wildcard-CORS because it returns
  public read-only information, not paid model output or private chat text.

## Tests and release gates

1. Run `npm run smoke:v98-origin-policy` (53 helper/source checks).
2. Run `npm run smoke:v98-staging-cors` (17 mocked preflight gate checks).
3. Run `npm run verify:offline` (includes 10 real-handler mocked CORS checks).
4. After deploying **private staging**, set:
   - `ZAKARIA_STAGING_URL` = approved HTTPS site root
   - `ZAKARIA_STAGING_SUPABASE_URL` = actual Supabase project root
   - `ZAKARIA_STAGING_PUBLIC_KEY` = project anon/publishable key
   Then run `node scripts/check-staging-chat-cors.mjs`.
   It sends two **OPTIONS only** preflights; no paid model prompts.
5. Run the separate real live-provider canary and compiled browser tests.
   If the platform/gateway overwrites Origin or rewrites OPTIONS responses, the
   staging gate should fail; inspect the platform before launch.

The repository has no access to staging settings or live traffic. Passing local
mocked checks must never be recorded as passing a deployed CORS preflight,
Supabase authentication/RLS, live model provider or an independent Islamic review.
