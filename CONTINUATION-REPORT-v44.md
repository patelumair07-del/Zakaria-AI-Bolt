# Zakaria AI v44 continuation report

The v44 update addresses a concrete cross-path validation inconsistency. v43 tightened canonical source URLs at the live-response boundary, but saved-chat parsing used a duplicate validator that did not enforce exact URL serialization. Source URLs could thus be normalised when a saved conversation was reloaded. A shared validator now guards both entry points.

Changed files:
- `src/features/chat/source-validation.ts` (new canonical source metadata validator)
- `src/zakaria-ai/provider/response-validation.ts` (delegates to shared validator)
- `src/features/saved-conversations-api.ts` (delegates to shared validator)
- `src/features/saved-conversations-api.test.ts` (regression test for non-canonical URLs in persisted data)
- `scripts/smoke-provider-response-validation.mjs` (19 checks)
- `scripts/smoke-saved-conversations.mjs` (10 checks)
- `scripts/smoke-quran-provenance.mjs` (updated to recognise shared provenance validator)
- `scripts/verify-offline.mjs` (updated expected assertions)

Verification: offline suite 974/974 across 41 suites; TypeScript/TSX syntax scan 89/89 with zero syntax diagnostics; heuristic secret scan passed; dedicated provider and saved-conversation smoke checks passed. Vitest was not run because `node_modules` is absent. Production build, semantic typecheck and live integrations remain unverified. Do not mark ready for final review.
