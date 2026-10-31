# Zakaria AI v142 — forwarded-IP fallback safety
31 October 2026 · Successor to v141

## Concrete bug and resolution

A blank `X-Forwarded-For` header could previously cause `getClientIdentifier()` to fall back to `X-Real-IP`. A gateway might overwrite the forwarded header but leave `X-Real-IP` client-controlled. In that configuration, an attacker could influence the per-IP quota key. This is a conditional deployment risk, **not evidence that the project's actual (unverified) gateway is misconfigured**.

v142 now treats **any present `X-Forwarded-For` header** as authoritative for selecting the parsing branch: if blank, malformed or a comma-separated chain, it returns null (HTTP 503 fail-closed from the actual Edge handler), instead of using another header. A genuinely absent `X-Forwarded-For` can still use verified `X-Real-IP`, preserving supported single-header gateway configurations. If header trust is disabled, both are ignored as before.

## Files changed

- `supabase/functions/_shared/client-identifier.ts`: fail closed on blank forwarding header, don't fall back to X-Real-IP.
- `src/zakaria-ai/rate-limit/logic.ts`: align the legacy test helper's behaviour.
- `src/zakaria-ai/rate-limit/__tests__/client-identifier.test.ts`: correct Vitest fixture.
- `scripts/smoke-v136-proxy-identifiers.mjs`, `scripts/smoke-v137-forwarding-chain.mjs`: update previous acceptance expectations.
- `scripts/smoke-v133-stack-runtime.mjs`: exercise actual Edge handler with a blank forwarded header and synthetic fallback header; require rejection before DB and Groq.
- `scripts/smoke-v142-blank-forwarded.mjs`: 21 focused header-precedence and CI checks.
- `scripts/verify-offline.mjs`, `package.json` and both GitHub workflows: integrate updated checks.

## Tests actually executed in this workspace

- **307/307** dependency-free suites passed, with **105,006,835** reported assertions; the vast majority are procedurally repeated or synthetic and do not demonstrate real service readiness.
- **21/21** focused v142 header checks passed.
- **17/17** real-code React provider → Edge handler integration cases passed with MOCKED RPC and Groq HTTP.
- **158/158** TS/TSX syntax checks passed.
- **Both modified TypeScript modules passed a focused strict TypeScript check** using a globally installed compiler.
- Release configuration checks and heuristic secrets scan passed.
- `npm ci --offline` failed: `ENOTCACHED` on `yallist@3.1.1`. Real Vitest, TypeScript project build, Vite production output and Chromium React verification are unverified.

This is a fail-closed refinement, not an authentication mechanism. A trusted gateway must overwrite/strip incoming client IP headers. Live gateway authenticity remains untested and public chat must not be enabled without it. No GitHub, Supabase, PostgreSQL, Groq, DNS or deployment state was changed.

## Release decision

**Code: candidate for private network-enabled CI review.** Not production approved. The static seven-page HTML preview is unchanged and is NOT an AI-backed website. Historical IP **99.2%** and PLR **55.5%** are subjective project-planning estimates, not certified percentages, and remain unchanged.

### Next required external actions

Run GitHub Actions `Zakaria AI - Real React dependency and build proof` in a connected private repository, confirm locked npm installation, full Vitest/TypeScript/Vite output and real Chromium UI; then validate Supabase Auth/PostgreSQL/RLS, the gateway's actual overwrite behaviour and the explicitly-approved budgeted Groq staging canary. Do not use a live secret in a Vite public env variable.
