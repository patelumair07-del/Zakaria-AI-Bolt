# Zakaria AI v51 — adversarial source-validation expansion

## Changes
- Added `scripts/smoke-source-validation-adversarial-expansion.mjs` with 1,347 additional deterministic checks around canonical Qur'an-translation source URLs.
- The new matrix exercises suspicious URL tails, non-canonical/hostile hosts, and canonical-path boundary variants. Cases assert rejection by the shared `parseChatSourceMeta` validator.
- Registered the suite in `scripts/verify-offline.mjs`; the existing checks remain intact.
- Kept all additions dependency-free and reproducible; no live religious source is queried and no religious authenticity claim is made.

## Verification
- Offline verifier: 5,847/5,847 checks across 45 suites.
- Provider response validation smoke test: 20/20.
- Syntax scan: 89 TypeScript/TSX files transpiled with zero syntax diagnostics.
- Heuristic handoff secret scan passed. This does not prove all secrets or personal data are absent.

## Limitations
- These are offline checks against the local validator, not proof of deployed API or browser behaviour.
- No full dependency install, Vitest suite, semantic type-check, production build, live provider/Supabase integration, database/RLS/auth lifecycle validation, manual browser/mobile audit, or community content-permission confirmation was performed.
- Project remains not ready for final external review or public deployment.
