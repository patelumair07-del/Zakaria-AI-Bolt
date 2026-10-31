# Zakaria AI v147 — zero-spend gateway preflight

## What this revision adds

A deliberately opt-in, *non-model*, deployed-staging check:
- `scripts/check-v147-zero-spend-staging-gateway.mjs`, exposed as `npm run verify:v147-staging-gateway`.
- `scripts/smoke-v147-zero-spend-staging-gateway.mjs`, 17 **mocked** transport/security tests automatically invoked in CI and `verify:offline`.
- An exact browser Origin and public legacy **anon JWT** for Supabase `verify_jwt=true`; private keys, publishable-only keys and mismatched project refs are refused before networking.

The operator must explicitly set `ZAKARIA_STAGING_ZERO_SPEND_APPROVED=1`, a canonical Supabase staging URL, the exact project ref, the **public** legacy anon JWT, and a private HTTPS site Origin. By default, the live probe refuses to run.

Only **OPTIONS** (real browser-style CORS preflight, without credentials) and **GET** (expects **405 Method Not Allowed** from the chat handler) are emitted. There are no POST requests, messages, bodies, Groq calls, or paid-model invocations. Both responses must show an exact permitted origin, `Vary: Origin`, no-store, and nosniff. The script never prints the token or endpoint on failure.

This targets **`zakaria-ai-chat-staging`** only and cannot accidentally talk to the ordinary production slug. It must remain on an approved isolated private test environment.

## What a green v147 live probe would prove

- The supplied public anon JWT passes the deployed gateway for this staging project;
- The specified private browser Origin receives a valid CORS preflight and safe response headers;
- The GET request reaches the staging function's method guard.

## What it DOES NOT prove — still launch blockers

- Trustworthiness of proxy-supplied IP headers, shared rate limiting and budget RPC;
- Actual POST chat availability, provider key configuration, a Groq-generated Deen answer;
- Religious content correctness, qualified scholarly/editorial approval;
- Proper production slug deployment, real mobile/browser experience on the intended domain;
- Account, privacy, consent and deletion behaviour against the deployed backend;
- Any formal security certification, mosque endorsement, public deployment or cost approval.

**Live probe was not run in this change.** Mocked tests exercise the code, but they do not establish that the connected deployment is correctly configured. Do not flip `ZAKARIA_TRUST_PROXY_IP_HEADERS` to true until the edge gateway is confirmed to overwrite client headers safely.

Current code branch progression: draft v145 → v146 → v147. Do not merge v147 independently without its v146 parent.

Official references: https://supabase.com/docs/guides/functions/auth-headers and https://supabase.com/docs/guides/functions/auth.
