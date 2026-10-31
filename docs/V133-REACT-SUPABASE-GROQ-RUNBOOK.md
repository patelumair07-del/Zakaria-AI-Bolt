# Zakaria AI v133 — React, Supabase and Groq unblock runbook

Status: **local source and mocked integration confirmed; live services and production bundle NOT verified**. This checklist must run against a **private, disposable staging project**, never real personal accounts. Never paste any secret, token or production data into this report.

## What was proved in the current offline workspace

- Node 22.16.0, global TypeScript and Chromium exist; the v132 lockfile accurately matches the package manifest, with 138 locked package records.
- `npm ci --offline` fails on uncached `yallist@3.1.1`. Registry DNS fails for the npm registry, an npm mirror and jsDelivr; direct Cloudflare-IP TLS also fails to connect. This is an environment egress problem, not a demonstrated React code defect.
- `scripts/smoke-v133-stack-runtime.mjs` executes the original browser chat provider and real Edge request handler, replacing **only** the Deno Supabase npm import with an in-memory test client. All database RPC and Groq HTTP responses are mocked. This verifies source-level runtime paths, not successful third-party deployment.
- The public chat function uses `verify_jwt=false`. Its browser caller now puts the public key in `apikey` only: publishable API keys are not user JWTs. Account endpoints still require actual Supabase Auth session bearer tokens.
- Provider JSON and finish reasons now fail closed for HTML responses or explicitly truncated/filter-terminated completions.

## The correct path to a real React build

1. Use a reviewed copy of this **exact v133 ZIP** on a machine/GitHub Actions runner with outbound npm registry access. Install Node 22.12+ and execute `npm ci --no-audit --no-fund` from the extracted project root. Do not delete or rewrite `package-lock.json` to work around the network block, and do not use a lookalike third-party registry without a security review.
2. Run `npm test -- --reporter=dot`, `npm run typecheck`, `npm run build`, `npm run verify:dist` and `npm run smoke:browser`. These commands must all pass against the compiled **React** bundle, not the offline static PWA. The updated v133 CI job requires the same tests and archives the compiled dist for review.
3. Configure **only** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with the staging project's public values when building React. The frontend must never contain service-role, secret or Groq keys. Confirm the deployed app's chat request goes to the **same staging project**, not a stale project from an earlier build.
4. Create a disposable Supabase staging project, apply the current migrations in their reviewed order, and run the destructive RLS/concurrency/deletion tests **only** on a verified isolated disposable database. Confirm `supabase/config.toml` has chat `verify_jwt=false` and account-deletion `verify_jwt=true`. Re-deploy Functions and compare the actual deployed settings; source config alone does not prove deployment.
5. Set server-side `ZAKARIA_AI_PROVIDER_KEY`, optional `ZAKARIA_AI_MODEL` (the current default is `openai/gpt-oss-120b`), `ZAKARIA_AI_ALLOWED_ORIGINS`, Supabase project credentials and mandatory database RPCs. The public chat requires a **trusted, gateway-controlled** client IP for the shared rate limiter. `ZAKARIA_TRUST_PROXY_IP_HEADERS=true` is safe **only after** verifying the gateway strips/overwrites attacker-supplied forwarding headers. If not verified, leave it false and adopt an authenticated, verified server-side caller identifier rather than disabling rate limits.
6. Deploy private HTTPS React from the exact tested Git commit. Check `/build-info.json` revision, headers and compiled browser mount, then run `npm run verify:staging` with authorised, disposable canary configuration. This executes a single benign question through the Edge Function to Groq and MUST return a `live` response; model answer correctness is separately reviewed. Perform real account and database canaries independently.
7. Obtain source accuracy, independent Deen/safeguarding, accessibility, privacy/retention and mosque contact/facilities sign-offs before public launch. No mosque endorsement is implied.

## Useful failure signatures

| Symptom | Likely boundary | Safe next check |
|---|---|---|
| `ENOTCACHED yallist` or `EAI_AGAIN` | npm egress/cache | Run locked npm ci on a network-enabled runner; keep lockfile unchanged |
| React `Cannot find module react` | dependencies missing | Fix npm installation before interpreting TS diagnostics |
| Edge HTTP 503 before model call | missing trusted client identity / rate-limit RPC | Verify gateway IP rewrite, service-role config, deployed migration |
| Edge HTTP 429 | per-caller throttle or daily Groq budget | Check counter policy; do not bypass |
| Edge `not-configured` | no server Groq key | Configure Edge secret; never put it in VITE variables |
| Groq HTTP 502 or invalid JSON | rejected provider/JSON/content-type/finish reason | Inspect non-sensitive staging logs; do not return raw upstream errors to browser |
| Browser HTTP 403 | origin allowlist | Confirm exact deployed HTTPS origin, not wildcard |
| React mounted but AI fails | possible wrong built `VITE_SUPABASE_*` | Confirm staging request target, public key and deployed Edge revision |

### Commands that deliberately do **not** prove live readiness

`npm run verify:offline`, `npm run smoke:v133-stack`, source syntax scan, screenshots and standalone HTML previews. These may be valuable but are NOT live React, PostgreSQL, Supabase Auth, Groq or public launch evidence.
