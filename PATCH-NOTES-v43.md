# Zakaria AI v43 — source-link validation hardening

## Change
- Source URLs returned by the untrusted edge-function response must now be canonical: the supplied URL string must exactly match the platform URL parser's normalized serialization.
- This rejects non-canonical source strings, including explicit default ports and whitespace-normalized inputs, rather than silently normalizing them into an allowlisted link.
- Existing strict HTTPS, host, path, credentials, port, query, fragment, source-kind, and metadata checks remain in place.
- Expanded dependency-free provider validation coverage from 13 to 16 checks, including query/fragment/port attacks, invalid metadata types, oversized labels, and safe handling of malformed optional source metadata.

## Verification
- `node --experimental-strip-types scripts/smoke-provider-response-validation.mjs`: 16/16 passed.
- `node scripts/verify-offline.mjs`: 970/970 assertions across 41 suites passed.
- `node scripts/syntax-scan.mjs`: 88 TypeScript/TSX files transpiled with zero syntax diagnostics.
- ZIP integrity checked after packaging.

## Limits
This is source validation hardening, not proof that the live AI pipeline is fully verified. Vitest, semantic typecheck, production build, real Supabase/provider calls, browser end-to-end testing, database migrations, accessibility, privacy, and security review remain release gates. A source link confirms retrieval metadata from an allowlisted endpoint; it does not independently authenticate a hadith or validate tafsir/interpretation.
