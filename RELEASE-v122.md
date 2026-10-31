# Zakaria AI v122 — static preview delivery pipeline

**Canonical input:** v121. The seven-page Zakaria AI design, v120 static website bytes and the v107–v121 safeguarding/privacy/account-deletion work are unchanged.

## What changed

1. Added a **manual, opt-in, draft-only static Netlify publish job** (`static_draft_publish`) after the `static_preview` real Chromium test. No `--prod` or custom-domain promotion.
2. Added a **strict eight-file public release preflight**, SHA-256 verification, symlink/extra-file rejection and explicit GitHub manual approval/credential checks.
3. Added a **sanitized, fail-closed Netlify draft URL receipt parser** (rejects unexpected URLs and production contexts).
4. Added 52 dependency-free focused checks and integrated them in CI and `verify:offline`.
5. Added an operator guide for secure GitHub/Netlify setup and accurate draft-only expectations.

## Evidence and limits

- Focused 52/52 local policy and fixture checks passed; no Netlify API calls were made.
- Complete offline checks: see `zakaria-v122-full-offline.log`.
- Real `npm ci`, React/Vitest/TypeScript build, deployed Supabase/Postgres/Groq, real HTTPS PWA install and Netlify remote publish remain unverified.
- `zakaria.ai` is a proposed domain; no verified ownership or purchase.
- The static website can be downloaded and used independently but has **no AI model**.
- The draft publication workflow does not upgrade an unreviewed app to production, and a Netlify draft URL is not private.

**Progress:** Maintain the prior IP 98.6% and PLR 55.5% *subjective* estimates until externally validated results become available; a new workflow alone is not deployment evidence.

Documentation: `docs/V122-STATIC-DRAFT-PUBLISH.md`.
