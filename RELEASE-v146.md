# Zakaria AI v146 — React / staging gateway compatibility

## Scope

The deployed **`zakaria-ai-chat-staging`** Edge Function currently has **`verify_jwt=true`**. The ordinary React provider historically targets **`zakaria-ai-chat`** (the public, `verify_jwt=false` design) and sends `apikey` only. These settings do not form an end-to-end staging chat connection.

v146 introduces an **explicit opt-in** browser gateway mode; it does not silently redirect traffic or change Supabase deployment.

| `VITE_ZAKARIA_CHAT_GATEWAY` | Destination | Allowed browser credential | Gateway headers |
| --- | --- | --- | --- |
| unset / empty / `public` | `/functions/v1/zakaria-ai-chat` | public anon or publishable key | `apikey` |
| `staging-jwt` | `/functions/v1/zakaria-ai-chat-staging` | legacy public **anon JWT only** | `apikey` and `Authorization: Bearer <anon JWT>` |
| anything else | none | none | refused before network |

The staging mode additionally requires a canonical Supabase project HTTPS origin. It never sends a publishable key as a fake bearer JWT and rejects a modern `sb_publishable_...` key **before contacting the staging function**. Such a key alone is incompatible with the currently deployed JWT-verified staging function. Service-role/secret credentials remain forbidden in React.

The private, explicitly budget-approved staging canary now applies the **same preflight rule**, so it cannot send a knowingly incompatible public-key-only request.

## What this does not prove

- **Not a live Groq smoke test.** All new provider tests mock requests, and the canary was not executed against Supabase.
- **Not deployed to Supabase or a public website.** Staging configuration is opt-in and requires correct public credentials; the existing public function slug is not deployed in this project.
- **Not mosque endorsement or scholarly certification.** Verified Zakaria content and sourced religious answers remain separate requirements.
- **Not a security review of future JWT-bypass deployment.** Do **not** switch the function to `verify_jwt=false` without reviewing authorization, gateway abuse, trusted client IP, database-backed limits, daily provider budget, and approved origins. CORS is not authentication.

## Verification

GitHub React TypeScript/Vitest and CI should run on this feature branch / PR. The new seven-case `chat-gateway.test.ts` verifies public-mode continuity, explicit JWT staging, rejection before network, destination, and transport headers. The existing `smoke-v144-groq-staging-transport.mjs` now checks the publishable-key rejection.

Only after a green run and an explicit, constrained private staging budget should a controlled live Deen provider canary be considered. No paid test is authorized by this PR.

Supabase docs: https://supabase.com/docs/guides/functions/auth-headers and https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys
