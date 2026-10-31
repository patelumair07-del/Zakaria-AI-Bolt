# Zakaria AI v44 — shared source-link validation

Date: 26 October 2026

## Problem fixed

The v43 live Edge Function response parser required source URLs to be canonical, but the saved-conversation parser independently reimplemented similar checks and silently normalised some non-canonical URLs. A source URL rejected when first received could therefore be accepted after a saved conversation was loaded again.

## Changes

- Added `src/features/chat/source-validation.ts` as the single canonical validator for clickable Qur'an translation and hadith source metadata.
- Required exact canonical URL serialization in that shared validator, in addition to HTTPS-only, allowlisted host/path, no credentials, no port, no query string, and no fragment.
- Reused the validator for live Edge Function responses and persisted saved-conversation messages to prevent validation drift.
- Added Vitest coverage for non-canonical source URLs when reloading saved conversations.
- Expanded dependency-free provider response smoke checks to 19 and saved-conversation checks to 10. Updated the offline suite expectations.
- Updated the Qur'an provenance source-structure smoke check to recognize the shared validator.

## Verification performed

- `node scripts/verify-offline.mjs`: 974/974 assertions across 41 suites passed.
- `node --experimental-strip-types scripts/smoke-provider-response-validation.mjs`: 19/19 passed.
- `node --experimental-strip-types scripts/smoke-saved-conversations.mjs`: 10/10 passed.
- `node scripts/syntax-scan.mjs`: 89 TypeScript/TSX files transpiled with zero syntax diagnostics.
- `node scripts/scan-handoff-secrets.mjs`: heuristic scan found no disallowed `.env` files or recognised high-confidence credential patterns.
- ZIP integrity checked after packaging.

## Important limitations

These checks are not the same as running Vitest, semantic TypeScript checks, a production build, live Supabase/provider integration, database migrations, browser end-to-end checks, or a security/accessibility/privacy review. Those remain outstanding release gates. A source link indicates allowlisted retrieval metadata; it does not independently establish hadith authenticity, scholarly interpretation, tafsir correctness, or a religious ruling. This is not final-review-ready.
