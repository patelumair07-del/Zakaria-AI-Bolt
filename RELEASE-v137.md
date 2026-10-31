# Zakaria AI v137 — fail-closed multi-hop proxy header hardening

**Date:** 31 October 2026. **Canonical parent:** `Zakaria-AI-v136-COMPLETE-SOURCE.zip`. Only the latest canonical code tree was edited; the seven main pages, offline static preview, Islamic-only scope, account protections, existing privacy and citation boundaries, and release guardrails remain intact.

## Concrete implementation

- Both `supabase/functions/_shared/client-identifier.ts` and legacy `src/zakaria-ai/rate-limit/logic.ts` now reject comma-separated `X-Forwarded-For` values altogether. The old code selected `split(',')[0]`, which can be supplied by a caller when a gateway appends forwarded IPs. A chain also prevents fallback to `X-Real-IP`. A single normalized address remains gated by explicit `trustProxyIpHeaders` **and** independently verified gateway overwriting, not merely by header syntax.
- Updated stale Vitest fixtures to expect rejection rather than falsely approving multi-hop values, and updated older dependency-free rate-limit checks. No security condition was loosened.
- Added `scripts/smoke-v137-forwarding-chain.mjs` (20/20 checks) to npm, offline runner and both GitHub CI workflows; expanded `scripts/smoke-v133-stack-runtime.mjs` to 15/15 simulated full request cases, proving the **actual Edge handler** denies a multi-hop header before database access or Groq spend.
- New `docs/V137-TRUSTED-GATEWAY-STAGING-GATE.md` details the mandatory real gateway-overwrite and database verification, and flags how this change may intentionally return 503 on real gateways that append addresses until fixed.

## Tests executed in this runtime

- **302/302** dependency-free offline suites passed, **105,006,710/105,006,710** reported assertions (including ~105 million repeated/synthetic tests, **not** independent Islamic correctness tests).
- **20/20** focused v137 original-code forwarding checks; **15/15** original-code Edge+frontend runtime cases with mocked Supabase RPC and Groq HTTP, including the new multi-hop rejection case.
- **158/158** TS/TSX transpile-only syntax scan; focused **strict semantic TypeScript check passed** for the two modified modules; **18/18** release-config checks; heuristic secret scan passed; both GitHub YAML files parsed.
- `npm ci --offline --no-audit --no-fund` still **FAILED (ENOTCACHED)** because `yallist@3.1.1` is absent. No full real Vitest, React/Vite production compilation, compiled-browser build or real provider/database authentication checks were run.

## Limitations and next steps

IP **99.2%**, PLR **55.5%** remain **historical subjective planning estimates**, not externally audited completion. The gateway flag still defaults off. A single-element forwarded header can still be spoofed if the upstream gateway fails to overwrite it. A genuine configuration must be tested in an isolated project, and if a gateway sends a list v137 intentionally rejects chat rather than accepts an unsafe rate-limit identity. No public deployment, secret changes, database mutation or real Groq invocation was made here.

Next: run the locked React CI workflow on an approved network-enabled GitHub runner; then verify gateway overwriting, durable PostgreSQL rate limiting, authentication and Groq with disposable staging credentials; obtain independent religious, privacy, safeguarding and mosque-source reviews before public launch.
