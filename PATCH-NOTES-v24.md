# Zakaria AI v24 — Standalone website preview

## What changed
- Added `Zakaria-AI-Website-Preview.html`, a single-file responsive website preview that can be opened directly in a modern browser without npm, React, Vite, or a network connection for its main interactions.
- Includes responsive navigation, hero section, reflection cards, capability cards, interactive demo chat, topic chips, expandable learning pathways, and clear community/official-status disclaimers.
- Demo chat uses local, illustrative responses only. It does not call a model, save questions, authenticate users, display verified daily Qur'an/hadith entries, or provide verified mosque information.
- Added `WEBSITE-PREVIEW-README.md` with run instructions and limitations.
- No live service or production deployment was created.

## Checks run
- HTML parser: passed.
- Standalone preview structure checks: 5/5 passed.
- Inline JavaScript syntax check (`node --check`): passed.
- Existing dependency-free verification suite: 869/869 assertions across 37 suites passed.
- TypeScript/TSX syntax scan: 87 files, zero syntax diagnostics.
- Secret-hygiene heuristic scan: passed.

## Still not verified
- Full React/Vite build and semantic TypeScript check (npm dependencies unavailable in this environment).
- Full Vitest run with installed dependencies, real browser E2E, real PostgreSQL migrations/RLS, and live-source network verification.
- Religious, privacy, safeguarding, and official community review.
