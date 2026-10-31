# Zakaria AI v140 — deployed React ↔ Supabase project identity
31 October 2026 · Canonical continuation of v139

## Primary result

A new read-only staging gate checks the ACTUAL served compiled Vite JavaScript, not a local `.env` file or the website's HTML alone. It requires exactly the expected, project-pinned Supabase origin, rejects any unexpected additional Supabase project, refuses server-key patterns and refuses HTML fallbacks/redirects/oversized responses. No supplied public key is transmitted by this check. It is invoked ahead of the pre-existing chat CORS and any explicitly approved paid Groq canary.

**Files changed**
- `scripts/check-v140-deployed-backend-binding.mjs` (new)
- `scripts/smoke-v140-deployed-backend-binding.mjs` (new)
- `.github/workflows/zakaria-ai-ci.yml` (staging and offline gates)
- `scripts/verify-offline.mjs` (register a new 20-check suite)
- `package.json` (scripts)
- `.env.example` (explicit public Vite variables)
- this release report and the top-level README release pointer

## Executed checks
- 20/20 new v140 mocked staging-binding scenarios PASS (no real network).
- 305/305 dependency-free offline suites PASS, 105,006,787 reported assertions (predominantly synthetic/repetitive).
- 158 TypeScript/TSX source-syntax scans PASS (does not prove full semantic typecheck).
- 18/18 release-configuration checks PASS.
- Heuristic credential scan PASS.
- GitHub CI YAML parsed (both workflows).
- `npm ci --offline` FAILED with `ENOTCACHED` for `yallist@3.1.1` (the container cannot fetch npm dependencies).

## Boundaries and limitations
The added binding check only covers the script named by the compiled React HTML entrypoint. A future dynamic-import setup may require extending the gate to a bounded, verified dependency graph. It checks public compiled JavaScript for expected project references and known server-token patterns; it does not cryptographically authenticate that a public key belongs to the project, guarantee no unknown secret formats are present, or verify network authentication. An intentionally hard-coded project URL in unrelated bundled text might satisfy the check: real browser/network inspection is still required.

No npm dependency install, real React build, full Vitest, hosted GitHub workflow, live Supabase Postgres/Auth or live Groq response was achieved in this execution environment. No domain or production deployment was configured. The project retains the pre-existing security/privacy design and seven pages unchanged.

Historical planning values, not objective metrics: **IP 99.2% / PLR 55.5%**; neither is raised for offline work.

## Next real steps
1. Connect/upload this source to a private GitHub repo and run `Zakaria AI - Real React dependency and build proof` on Node 22 and Node 24, inspecting actual `npm ci`, Vitest, TypeScript, Vite and Chromium outcomes.
2. Build and deploy a private HTTPS React staging site with only the public `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` values. Never add service-role or Groq credentials to frontend environment variables.
3. Configure the disposable Supabase project with migrations, approved CORS origins, verified trusted-proxy IP-header behaviour and server-only Groq credentials; check low usage limits.
4. Manually dispatch `Zakaria AI CI` with `staging_url` and pinned staging vars/secrets. New v140 binding gate must pass, then CORS/reauth/headers can be checked. Approve a paid-model canary only when explicitly permitted and budgeted.
5. Reconcile real failures; request mosque content approval and professional security review before any public launch.
