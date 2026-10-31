# Zakaria AI v87 — Source transparency and privacy at the point of use

**Date:** 29 October 2026. **Base:** verified v85 source ZIP. The v86 path provided in this conversation had only document exports, not the complete development tree; this release is explicitly based on the complete v85 ZIP, plus the changes listed below.

## Implemented and integrated in v87

1. **Per-answer Source & Trust Check:** each assistant message now has a keyboard-accessible expandable provenance panel with five guarded states: AI answer with no attached source record; canonical Qur’an translation record link; canonical hadith collection record link; offline/fixed/non-model response; and server-side citation-safety fallback.
2. **Citation fallback signal across the full stack:** the existing Supabase chat Edge Function was already emitting `citationSafetyFallback: true` when rejecting an unsupported citation. v87 safely parses that literal boolean, carries it through the live provider and chat state, and gives it priority over any contradictory source metadata. This is more useful than quietly presenting the fallback as a normal AI answer.
3. **Source-link hygiene:** source URLs are validated by `parseChatSourceMeta` before rendering, copying, or giving a user a link. Labels now explain that syntactically valid links from saved/imported records do **not prove** the source was retrieved, that a hadith was independently authenticated, or that an Islamic ruling is valid.
4. **Saved-chat fallback integrity:** an answer marked as a citation-safety fallback keeps that flag across save and restore. Conflicting attached source metadata is discarded instead of being rendered as evidence.
5. **Local privacy preflight before AI submission:** both Enter and the Send button check for obvious passwords/API tokens, email addresses, UK mobile numbers and checksum-valid payment-card-like strings. A user can remove details or choose **Send anyway**, retaining agency and preserving the ability to ask urgent safeguarding questions. The helper has no network, logging or storage operations, doesn't echo matched secrets, and discloses that pattern matching can miss private data.
6. **Honest offline/fixed reply label:** it no longer implies every non-live response is an ordinary prototype answer; some are fixed safety and source-availability responses.
7. **Accessibility and mobile styling:** keyboard-operable native `details`/`summary`, `role=alert` privacy prompt, visible focus outlines, and a high-contrast style for both panels.

## Testing and limitations

- `scripts/smoke-v87-chat-trust.mjs`: **188/188** behavioural and source-integration checks (pure evidence classifier, source validation, privacy detector, Luhn check, fallback metadata parser, saved-chat sanitisation, UI wiring).
- Full dependency-free verification: **10,002,865 / 10,002,865 checks across 100 suites**. Existing source-contract tests were strengthened/updated for the new validation and wording, then all rerun. These counts include millions of repeated property cases and are **not** millions of unique facts or end-to-end tests.
- Syntax scan: **121 TS/TSX files**, no syntax diagnostics.
- Heuristic credential scan: **passed**. A test originally contained sample token strings; those fixtures were safely re-expressed before the final scan. This scan does not prove perfect secrecy.
- Narrow `tsc` check on privacy preflight, evidence, response-validation and chat message factories: **passed**. Full `npm run build` attempted, **failed** because React/Vite/Vitest package/types are missing in the current environment, leading to widespread module errors; no browser build or E2E testing can be claimed.
- No live Supabase database/migrations, authorised mosque data approval, source scholar review, security penetration test, staging deployment or real browser interaction occurred.

## Two progress estimates

- **Feature implementation: 88.9%** (was 88.2% in v85). An estimate reflecting working source changes and local tests, not a statistical metric.
- **Verified production launch readiness: 52.0%** (unchanged). More browser and source checks cannot substitute for successfully building, deploying, testing real accounts/RLS and getting religious/local approval.

## Next high-priority tasks

1. Install exact dependencies on a networked CI/staging machine (`npm ci`), then run `npm run build`, `npm test`, `npm run verify:dist` and browser tests; fix any real errors.
2. Run PostgreSQL migrations against a disposable database and verify real cross-account RLS, retention, account deletion and reviewer permissions.
3. Deploy private HTTPS staging and test that unsupported citations, timed-out retrieval, account switches, import/export, and privacy prompts behave as intended on mobile and desktop.
4. Obtain consent and explicit approval for local Zakaria Masjid data and content, plus independent Islamic/safeguarding review. Do not imply official endorsement before it exists.

**Scope reminder:** Zakaria AI is an independent educational Islamic/Deen companion, not a scholar, emergency service or verified official mosque representative. Sources and citations require human scrutiny.
