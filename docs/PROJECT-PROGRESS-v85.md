# Zakaria AI v85 — Feature quality, private learning backups, scholar handoff

**Date:** 28 October 2026. **Base:** v84 (50 guided Deen activities).

## Delivered in v85

1. Replaced 50 nearly identical activity instructions with 50 different, actionable guides addressing the actual topic (Qur’an study, Salah learning, du’a/dhikr, character, and verification). These prompts do not assert unverified hadith, provide fatwas, or imply mosque approval.
2. New `src/features/deen-activity-backup.ts`: strict versioned, size-bounded activity snapshot validation, canonical completion IDs, note length limits, duplicate and unknown-ID rejection, and a draft-question formatter for a qualified scholar.
3. Integrated optional *password-encrypted* export and restore of activity notes and checkmarks in `DeenActivityHub.tsx`, using existing PBKDF2-SHA256/AES-256-GCM helper with a new distinct AAD purpose `deen-activities`. The password is cleared after starting an operation, is never uploaded or persisted, and is deliberately non-recoverable.
4. Restore checks file size, authenticated purpose, decrypted schema, confirmation and live page visibility. A generation guard rejects a late import after a page-hide, page-unload, clear action or component unmount.
5. Added an opt-in "Copy question for a qualified scholar" workflow. The output is explicitly marked UNVERIFIED DRAFT and removes control/directional characters. Clipboard use requires a secure context. The interface warns that clipboard copies may remain after the page closes.
6. Added `scripts/smoke-v85-deen-activities.mjs`: 220 targeted checks, including 50 distinct guides, 50 stable IDs, note validation, cross-purpose denial, wrong passwords, tampered envelopes, UI source-level integration and archive lifecycle guard.

## Verification and honesty

- Run `node scripts/verify-offline.mjs` for the full existing + v85 dependency-free suite. This checks source modules; it is **not** a production React, end-to-end or security penetration test.
- Run `node scripts/syntax-scan.mjs` to transpile TS/TSX for syntax only.
- Run `node scripts/scan-handoff-secrets.mjs` for a heuristic pattern scan.
- The npm registry request in this environment returned `EAI_AGAIN` for `registry.npmjs.org` on 28 Oct 2026. Dependencies remain unavailable; there was no complete Vite build, Vitest run, or semantic TypeScript typecheck.
- No working Supabase project or disposable PostgreSQL server was available. No migration was executed. No deployed staging domain was tested.
- No formal independent mosque trustee or scholar approval has been obtained. The timetable must continue to show that approval is unconfirmed.

**Estimated implementation:** 88.2% (v84 87.0%). **Verified production readiness:** 52.0% (unchanged). Both are planning estimates, not independently validated statistical measures. Existing offline counts are dominated by millions of generated/iterated checks, not millions of unique Islamic facts.

## Remaining critical path

1. `npm ci` on a network-enabled machine, `npm run typecheck`, `npm test`, `npm run build`, and `npm run verify:dist` (fix actual failures, if any).
2. Run disposable local PostgreSQL migration/safety tests; verify Supabase Auth/RLS direct API isolation and account deletion.
3. Deploy private staging, run its HTTPS/content-hash/header and actual UI interaction gates; test mobile, browser accessibility and cross-account privacy.
4. Obtain authorised source/consent for mosque data and formal Islamic/safeguarding review before launch.

Please do not describe this release as approved, deployed, or ready for public use.
