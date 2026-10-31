# Zakaria AI v46 — 1,500 offline assertions and clearer source disclaimers

## What changed
- Added `scripts/smoke-source-validation-matrix.mjs`, a deterministic 525-case regression matrix against the shared chat-source validator and edge-response parser.
- Covered incompatible Qur'an provenance values, blank/overlong translation labels, hostile or non-canonical source URLs, malformed metadata types/lengths, and the rule that invalid optional citation metadata must not discard otherwise valid answer text.
- Registered the new suite in `scripts/verify-offline.mjs`. The aggregate offline verification now reports **1,500/1,500 assertions across 42 suites**.
- Updated the source notes shown in `src/components/ChatSection.tsx` to make clear that Quran and hadith links are retrieval-only, not independent scholarly authentication, and do not establish interpretation or a religious ruling.
- Adjusted the existing Qur'an provenance smoke test's expected UI wording remains compatible with the more explicit disclaimer.

## Verification evidence
- `node scripts/verify-offline.mjs`: 1,500/1,500 assertions across 42 suites passed.
- `node --experimental-strip-types scripts/smoke-provider-response-validation.mjs`: 20/20 passed.
- `node scripts/syntax-scan.mjs`: 89 TS/TSX files transpiled with zero syntax diagnostics.
- `node scripts/scan-handoff-secrets.mjs`: heuristic scan found no disallowed `.env` files or recognised high-confidence credential patterns.
- Archive integrity checked with `unzip -t`.

## Limits
These are dependency-free source-level checks. They do not substitute for full Vitest, semantic TypeScript checking, production build, browser/mobile accessibility checks, live AI-provider testing, deployed Supabase and database/RLS testing, or independent security/privacy review. The secret scan is heuristic, not proof of absence of secrets. Source retrieval metadata does not establish religious authenticity or scholarly approval.
