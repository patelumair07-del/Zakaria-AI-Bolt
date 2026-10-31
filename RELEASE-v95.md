# Zakaria AI v95 — production launch gate hardening (29 October 2026)

**SOURCE-ONLY REVIEW BUILD. NOT A LIVE WEBSITE. NOT APPROVED FOR PUBLIC OR COMMUNITY USE.**

## Main improvement: evidence-based private staging certification

v94 checked a staged HTML shell, HTTPS/security headers, and whether linked compiled assets could be retrieved. It did not assert that a browser successfully executed the deployed React app, or that a configured AI provider was actually reachable. v95 adds both *required* stages to the **opt-in workflow_dispatch staging job**, in this order:

1. `node scripts/check-staging-release.mjs`: real HTTPS response, headers, hashed JS and CSS download checks. Now rejects missing CSS and unexpected extra script tags.
2. `node scripts/check-browser-available.mjs`: fail closed if actual Chrome or Chromium is missing.
3. `node scripts/smoke-staging-browser.mjs`: isolated headless Chromium loads actual HTTPS staging URL and requires mounted React landmarks (not an uncompiled shell).
4. `node scripts/check-live-staging-provider.mjs`: sends exactly one synthetic nonpersonal Islamic question (`What is wudu?`) to a preconfigured Supabase-hosted chat Edge Function; requires a valid, bounded `mode: "live"` response with no-store/no-sniff headers. Explicitly rejects demo fallback, fixed refusals, errors and missing configuration. **This makes one real provider request if invoked with staging credentials and may incur provider costs.**

The CI `app` job now explicitly requires browser availability and runs the new staging-gate self-tests. The original application and database CI jobs remain configured but their execution in GitHub Actions has not been observed in this environment.

### Offline results actually executed in this v95 work session

- 250 / 250 offline suites; 100,003,902 / 100,003,902 assertions passed **unchanged** from v94. Repetitive numeric checks are not independent religious validation.
- 16 / 16 new staging-browser/gate synthetic tests passed.
- 18 / 18 new staging-provider-canary synthetic tests passed.
- 27 / 27 older HTTP/staging asset integrity tests passed with tighter validation.
- 18 / 18 existing static release configuration checks passed.
- Secret-pattern scan passed (heuristic only).
- Syntax-only transpilation of 125 TS/TSX files passed (NOT typecheck).
- Actual Chrome/Chromium executable detected in this local container.

### BLOCKED / no successful execution

- `npm ci` could not restore real packages from the network; the attempted install stalled without completing. The partially created `node_modules/` directories are empty (not accepted as dependencies).
- Full `npm test`, semantic `typecheck`, and `npm run build` remain **not passed**. `dist/` is missing, so dist audit and compiled React browser check correctly return BLOCKED.
- No staging root URL or Supabase project credentials supplied. The actual deployed HTTPS React gate, live Groq/Supabase canary, remote HTTP host check and auth/RLS tests are **not performed**, not passed.
- No live PostgreSQL 16 migrations/RLS, backend rate-limit concurrency check, independently validated religious sources, scholarly signoff, privacy/safeguarding review or branding permission has been obtained.

## Manual staging configuration (one-time, do not put tokens into source ZIP)

In GitHub repository Actions configuration use a manually triggered `Zakaria AI CI` workflow with `staging_url` set to a canonical public HTTPS root (private/unadvertised staging site). Configure:

- Repo Actions variable `ZAKARIA_STAGING_SUPABASE_URL`: `https://<project-ref>.supabase.co/` (staging project, not production).
- Repo Actions secret `ZAKARIA_STAGING_PUBLIC_KEY`: **public** Supabase publishable or anon key, never service_role or `sb_secret_`.
- Real Edge Function secret `ZAKARIA_AI_PROVIDER_KEY` only in the staging Supabase project.
- Separately configure the compiled frontend `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the same staging project. A source-only build without these values may render the demo UI; it does not satisfy the staging provider gate.

Run the required real CI build, Chromium smoke and disposable PostgreSQL tests. Staging needs a working model key, rate-limit DB tables and a compliant HTTPS host. The optional provider canary will make one live paid-model request, without personal input. For a self-hosted/custom Supabase domain, adjust and re-review the intentionally strict endpoint allowlist before enabling the gate.

## Estimates — subjective planning, not verified quality

- Implementation: **93.1%** (v94: 92.8%).
- Production launch readiness: **54.0%** (v94: 53.0%) for stronger fail-closed staging acceptance criteria and clean local test evidence. No additional *operational* gate was actually cleared, so it remains far from public release. Do not infer that 54% of the required approvals are completed.

**Never present this package as an endorsed mosque service or as providing verified Islamic legal answers.**
