# Zakaria AI v144 — real staging transport fixes (GitHub review branch)

**Parent:** `zakaria-v143-source-build` (commit `32cb80a3fa75579639bf2428a5c4dce59d8e072e`).

## Evidence found on connected services, 31 October 2026

- GitHub Actions run [41187971238](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/41187971238) passed locked npm install, 309-suite regression, Vitest, semantic TypeScript, Vite build, dist audit, and compiled Chromium smoke on both Node 22 and 24, **on the v143 feature branch only**. This is not evidence the old `main` branch has the v143 app or that live chat works.
- The connected Supabase project reports two **ACTIVE** Edge Functions: `zakaria-ai-chat-staging` and `zakaria-timetable-staging`. The chat function is deployed with **`verify_jwt=true`**, which matters for request authorization.
- The old `scripts/check-live-staging-provider.mjs` targeted `/functions/v1/zakaria-ai-chat` (the **non-staging slug**), while the project actually deploys `zakaria-ai-chat-staging`.
- The same script sent only `apikey`. For the deployed JWT-verifying Edge Function, a **legacy public anon JWT** must also be supplied as `Authorization: Bearer <anon-JWT>`. Modern `sb_publishable_` keys are **not JWTs** and must never be used as Bearer.
- No live Groq response or production launch was verified. The presence of a GitHub Groq secret was **not read or confirmed** (and should not be printed).

## v144 proposed changes

1. Restrict the paid canary to the currently deployed `zakaria-ai-chat-staging` path, never accidentally target the production function.
2. For a validated, public **legacy anon JWT**, include both `apikey` and `Authorization` headers. For a validated **publishable** key, include `apikey` only, and remember: `verify_jwt=true` cannot authorize a publishable-only call; the backend must be consciously reconfigured with its own authorization strategy before that works.
3. Add **11 mocked tests** for the function route, key types, secret-key rejection, JWT 401, off-topic refusal ordering, and no accidental paid request after a blocked first phase.
4. Enable Node 22/24 GitHub Actions verification on the v144 branch. The CI build is **credential-free**; it cannot itself prove a live chat.
5. Leave Supabase deployed functions, database, all actual secrets, primary `main`, and production web hosting **untouched**.

## What the user’s “Groq connected to GitHub” means

Putting the Groq credential in a GitHub Actions secret is safer than committing it into source, **but GitHub Actions secrets do not appear automatically as Supabase Edge Function environment variables**. The deployed chat code expects the **server-side Supabase secret `ZAKARIA_AI_PROVIDER_KEY`**. Setting that in Supabase must be handled separately, with a private, reviewed setup and safe budget limits. Never create a `VITE_GROQ_*` variable or put a Groq key in a React/browser build.

## Current launch blockers (do not hide them)

- Confirm a properly secured staging gateway and verify the request headers accepted in the real deployment. `ZAKARIA_TRUST_PROXY_IP_HEADERS` must not be enabled until the gateway has been shown to overwrite caller-supplied IP headers safely.
- Confirm the Edge function’s server-side Groq secret is provisioned without exposing it.
- Confirm the browser is built against the correct publishable/anon key, project URL, **and staging chat slug**; the normal CI build does not include staging credentials.
- Only with operator-approved paid canary, after a no-cost off-topic refusal, verify one benign Deen chat response. No paid request was sent as part of v144 development.
- No mosque approval, Islamic scholarly accuracy certification or public production launch is established by this change.

## Relevant checked guidance

Supabase [API key migration](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys) explains the legacy JWT versus modern publishable key authorization difference and `verify_jwt` limitations. Supabase [Edge Function secrets](https://supabase.com/docs/guides/functions/secrets) covers server-side configuration.
