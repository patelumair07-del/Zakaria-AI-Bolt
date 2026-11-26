# RC89 — staging AI readiness and safe workaround plan

## Current verified source state

The frontend staging session helper accepts the dedicated staging Supabase project and only supplies a live-AI access token when all of these are true:
- staging authentication is explicitly enabled in the build;
- the user has a valid, non-expired, verified session;
- the live-AI staging flag is explicitly enabled;
- the configured function slug is exactly `zakaria-ai-chat-staging`.

The provider client accepts only the two known function slugs: `zakaria-ai-chat` and `zakaria-ai-chat-staging`.

The repository's Supabase function configuration currently declares only `zakaria-ai-chat`. No separately deployed `zakaria-ai-chat-staging` endpoint has been verified. Therefore, do not enable the staging live-AI build flag or point it at production as a workaround.

## Safe workaround

Continue validating the frontend and edge-function code without deploying either function:
1. Keep `VITE_ZAKARIA_STAGING_LIVE_AI=false` in ordinary builds.
2. Exercise provider request construction, missing-session rejection, invalid-session rejection, session expiry and cancellation with mocked fetch/auth responses.
3. Test the edge handler in an isolated local Deno/Supabase test harness with fake auth, RPC and provider responses; never use production credentials.
4. Keep the staging auth, vault and timetable flags disabled unless the dedicated staging project and test accounts have been separately approved.
5. Treat a local/mock pass as code-level evidence only, not proof of deployed staging security.

## Requirements before a staging live-AI endpoint exists

- Confirm ownership and isolation of the dedicated staging Supabase project.
- Create a separate staging function configuration and endpoint; do not rename or repoint the production function.
- Require verified non-anonymous user tokens inside the handler.
- Set an exact staging-only `ZAKARIA_ALLOWED_ORIGIN`.
- Confirm database-backed rate limiting fails closed and is scoped to verified account IDs.
- Configure provider credentials only as staging server-side secrets, with a spending cap and rotation plan.
- Test two distinct accounts, anonymous and expired tokens, wrong origins, missing secrets, RPC failure, provider timeout, cancellation, payload limits and source-citation safeguards.
- Obtain explicit staging deployment permission before deploying. Production remains out of scope.

## Configuration documentation correction

The previous `supabase/config.toml` comments described per-IP rate limiting, fail-open behaviour and wildcard CORS. Those comments did not match the handler. The handler requires a verified non-anonymous account, uses a database-backed per-account limit that fails closed, and checks an explicit allowed origin. The config comments have been corrected in this branch; runtime behaviour has not been changed.

## CI/browser verification workaround

If GitHub-hosted runners remain unavailable, use an isolated ephemeral sandbox or a local runner to execute the exact lockfile workflow commands. Record commit SHA, Node version, npm version, command output and exit status. This is supplemental evidence only and must not be labelled as a successful GitHub Actions run. Browser acceptance should run against the exact commit and wait for the target page's rendered landmark after navigation.

## Release gate

No staging deployment, production deployment, database mutation, secret inspection, SSO change, merge or religious-content publication is authorised by this document. These require separate explicit approval.
