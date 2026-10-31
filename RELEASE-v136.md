# Zakaria AI v136 — IP-header correctness and Vitest repair

**31 October 2026. Canonical parent:** `Zakaria-AI-v135-COMPLETE-SOURCE.zip`. Keep its existing account security, seven full-page interface, knowledge policies and Groq/Supabase integration boundaries.

## Actual source changes

1. In `supabase/functions/_shared/client-identifier.ts`, a new `parseClientIp` accepts canonical IPv4 or bare IPv6 using strict grammar + WHATWG URL parsing. It rejects hostnames, ports, octal-like IPv4, out-of-range IPv4, scope IDs, overly long identifiers and malformed IPv6. Every trusted forwarded IP is normalized before the keyed HMAC rate-limit key is created. The function **still rejects all proxy headers by default**.
2. The older `src/zakaria-ai/rate-limit/logic.ts` test utility now requires explicit proxy trust and shares the actual Edge parser. It is **not** a client address authenticator; this does not circumvent gateway verification.
3. Fixed the stale Vitest fixtures in `src/zakaria-ai/rate-limit/__tests__/client-identifier.test.ts` (previously expected accepted forwarded headers without explicit trust). Updated legacy `logic.test.ts` fixtures to include default distrust and malformed-IP cases. This removes one identifiable likely failure in a future real Vitest run; Vitest **could not run here**.
4. Added `scripts/smoke-v136-proxy-identifiers.mjs` with 22 dependency-free original-code checks. It is included in `npm run verify:offline`, both GitHub workflows and the npm script `smoke:v136-proxy-identifiers`.

## Evidence collected

- 22/22 new checks passed, including IPv4/IPv6 normalization, invalid inputs and default distrust.
- 301/301 dependency-free suites passed, **105,006,689/105,006,689** reported assertions; millions are repeated procedural tests, not independent religious/safety reviews.
- Focused strict global TypeScript check passed for the two changed actual helper modules with an empty type root and no React dependencies.
- 158/158 TS/TSX syntax scan passed; 18/18 release-config checks; heuristic secret scan passed; existing 14/14 original-code mocked Supabase/Groq integration passed.
- Both GitHub workflow YAML files parsed. Their new smoke check is configured, not remotely executed.
- `npm ci --offline --no-audit --no-fund` **FAILED**: `ENOTCACHED yallist@3.1.1`. Network/DNS restriction persists. Real `npm test`, full semantic typecheck, React/Vite bundle, compiled Chromium, PostgreSQL migrations/RLS and Groq remain unverified.

## Limits and launch blockers

IP **99.2%**, PLR **55.5%** remain historical/subjective planning estimates, not independent completion certifications. Validating the shape of an IP address **does not prove its origin**. Before setting `ZAKARIA_TRUST_PROXY_IP_HEADERS=true`, an operator must experimentally verify that the deployed gateway overwrites caller-supplied forwarding headers and preserves the expected IPv4/IPv6 format. Never weaken the rate-limit or CORS gates to make chat appear live.

The decisive next step remains uploading this canonical source to an approved private GitHub repository and executing `.github/workflows/zakaria-real-react-build.yml`, then conducting disposable Supabase and Groq staging tests. No production deployment or external account was touched in v136.
