# v28 — DeepSeek review handoff packaging

- Added `DEEPSEEK-REVIEW-INSTRUCTIONS.md` with a structured independent review prompt covering source code, visible preview, religious safety, privacy/security, UX, test gaps, and severity-ranked findings.
- The standalone website preview is included in the source archive and should also be supplied to DeepSeek as a separate HTML file so it can inspect the visible design independently.
- No product behaviour or backend logic was changed in this packaging update.

## Checks performed for this handoff
- `node scripts/smoke-website-preview.mjs`: 31/31 assertions passed.
- `node scripts/syntax-scan.mjs`: 87 TypeScript/TSX files transpiled with zero syntax diagnostics. This is not a semantic typecheck or production build.
- `node scripts/scan-handoff-secrets.mjs`: no recognised high-confidence key/token patterns or disallowed `.env` files found; heuristic only.
- Full npm/Vitest/build verification has not been claimed because prior dependency installation attempts were blocked by registry DNS/network failure.
