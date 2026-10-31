# v135 — Practical React, Supabase and Groq unblock sequence

This is for the **full React chatbot**, not the standalone static learning preview. Never submit service-role or model keys through chat, browser JavaScript, public Git commits or CI logs.

## 1. Build on GitHub, not the isolated workspace

Use the canonical v135 complete-source ZIP as a private repository root so `package.json`, lockfile, `src/`, `supabase/`, `.github/` are at the top level. The existing `.github/workflows/zakaria-real-react-build.yml` runs automatically on `main/master` changes (or use Actions → Zakaria AI - Real React dependency and build proof → Run workflow).

The existing matrix uses official npm and the **unchanged** lockfile on Node 22 and Node 24. A successful run must pass `npm ci`, `npm test`, TypeScript, `npm run build`, `npm run verify:dist` and `npm run smoke:browser` before uploading the compiled `dist/` artifact. It uses no Supabase or Groq keys. If any stage fails, download `zakaria-v135-ci-status-node-22` or `-24` from that Actions run and inspect `v135-ci-build-status.json` for the **first failing/skipped stage**. See the Actions log for the compiler's actual diagnostics. Do not infer success from one green offline test job.

Never run `npm install` in place of `npm ci`, rewrite the integrity-pinned lockfile, install fake substitute packages, disable TypeScript strict checking or skip the browser gate simply to force a green badge.

## 2. If the online install still fails on GitHub

Check the error code and `steps.install.outcome` first: `ENOTCACHED` means missing offline cache; `EAI_AGAIN`/`ENOTFOUND` means DNS; `401/403` means registry or network policy; `EINTEGRITY` means a package hash mismatch and must fail closed; platform-specific optional `esbuild` packages must be resolved by normal npm, never copied from another architecture. Hosted runner network policies or registry outages need fixing in that runner, not changes to the app's auth policy.

## 3. Use a disposable *private* Supabase project only after compiled React is verified

- Apply checked-in migrations to a disposable database in order. Test RLS and the required `increment_rate_limit`, `reserve_ai_provider_daily_call` and account deletion reservation RPCs. Use the project's guarded migration tests; never point destructive tests at production.
- Build the frontend with only browser-safe `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (legacy anon or supported publishable key). No service-role key or Groq API key in `VITE_` variables.
- Provision server-side Supabase Edge secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ZAKARIA_AI_PROVIDER_KEY`, `ZAKARIA_AI_ALLOWED_ORIGINS` and any other required function secrets. Confirm that only intended browser origins can access chat; keep account deletion authenticated.
- Crucially **do not enable `ZAKARIA_TRUST_PROXY_IP_HEADERS=true` until the real Supabase gateway is shown to overwrite/validate forwarded IP headers**. Without a trusted usable IP, the chat handler deliberately returns 503 (no bypass). Never fix this by accepting arbitrary client-supplied IP headers or removing the shared rate limit.
- Verify user sign-in, fresh reauthentication vs refresh, saved-chat RLS/cross-account isolation and account deletion using explicit test users and operator approval. No real private user data.

## 4. Verify Groq behind the Edge Function

`openai/gpt-oss-120b` is listed as a supported Groq model at the time of the v135 check. A key's existence is not proof it is valid or has quota. Use a server-only read-only `/models` request or an operator-authorised private chat canary; check 200/429/5xx handling, output bounds, source verification, and model daily call budget. The browser must **never** call Groq directly. An API read or mocked output does not establish Islamic answer accuracy.

## 5. Launch remains gated

Only after a real signed-in browser, source-backed Islamic response, verified header and RPC trust, database privacy/cascade review, source approvals, retention policy, security review and qualified religious/safeguarding review should an operator consider public hosting. `zakaria.ai` remains only a preferred domain, not verified ownership or a live deployment.
