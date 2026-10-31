# Zakaria AI v126 — Auth trust-boundary hardening

Derived directly from the canonical v125 source. The seven main pages and independent-project branding remain unchanged. The static offline website assets are unchanged.

## Implemented changes

1. Validate all Supabase sign-in, sign-up and token-refresh responses against the existing strict stored-session schema before letting them become an app session. Reject malformed or missing expiry, wrong token types, invalid UUIDs, whitespace tokens, and oversized metadata.
2. Restrict returned token lifetime to positive safe integer at most seven days; reject missing and implausible server expiry instead of permitting `NaN` or string-based expiration.
3. Reject token refresh responses that unexpectedly change the authenticated user ID.
4. Apply the same safe, trimmed 80-character profile-name boundary to both the REST row and Auth metadata fallback.
5. Reject malformed profile-name types and fall back to safe metadata without displaying untrusted values.
6. Add a dependency-free runtime test that imports the actual TS browser-auth functions (with only the Vite env and Node extension-resolution seams adapted), mocks Supabase network responses, and runs 25 behavioral assertions. Register it with the existing full offline regression.
7. Update one legacy source-pattern assertion so it checks the new safe fallback instead of requiring outdated code text.

## Verification and limitations

- Local behavioral auth runtime checks: 25/25.
- Targeted strict TypeScript compile of account-api.ts and its imported helpers: PASS with a minimal temporary ImportMeta typing shim; not a full Vite app typecheck.
- Full dependency-free offline verification: see attached log; synthetic counts are inherited and not evidence of real world app coverage.
- Vite/Vitest production build, Supabase live Auth/database, Groq AI, hosted HTTPS/PWA: **NOT VERIFIED** in this environment.
- Previous IP 98.6% and PLR 55.5% are retained as internal estimates, not independently measured project readiness.
