# Zakaria AI v129 — canonical merged security + editorial release

**Date:** 30 October 2026. **Status:** Private-source and static-preview release. **Not a verified live chatbot, production website, mosque service, or approved deployment.**

## Exact provenance and single canonical branch

- **Security base:** the later `Zakaria-AI-v128-COMPLETE-SOURCE.zip` (previously 687 project files), including v127 account lifecycle protection and v128 Supabase account-ID-confirmed password recovery.
- **Editorial donor:** the separate `Zakaria-AI-v128-ALL-IN-ONE.zip`, specifically `3-FULL-REACT-SOURCE/Zakaria-AI-Bolt-v128/` (695 files), including the full-page visual redesign, temporary-by-default private reflection policy and privacy lifecycle tests.
- **v129 output:** approximately 707 project files before final documentation. All subsequent work must start from `Zakaria-AI-v129-COMPLETE-SOURCE.zip`, not independently from either v128 source.
- `docs/RELEASE-v128-SECURITY-BRANCH.md` and `docs/RELEASE-v128-EDITORIAL-BRANCH.md` retain the separate v128 histories. These are **not** interchangeable releases.

## Implemented code changes

1. **Retained secure account APIs.** The security-branch `src/features/account-api.ts` is byte-for-byte unchanged. Password recovery requires a bounded, correctly formatted, server-confirmed UUID and does not clear an unrelated account's stored session. Account-scoped sign-out/deletion and generation guards survive. AccountPanel gains only the documented temporary-form cleanup on pagehide/BFCache plus a disclosure; the cross-account guards were not replaced by the weaker editorial variant.
2. **Merged the full editorial React experience.** Hero, seven dedicated mastheads, seven in-depth sections, 7-page JSON, editorial CSS, and responsive layouts come from the editorial branch. Main pages remain Daily reflection, Your journey, Ask Zakaria AI, Explore, How it works, Community and Start here, with deeper learning tools preserved.
3. **Restored optional private reflection persistence.** A separate Deen practice reflection is temporary by default. User opt-in is required to save a readable local copy. Legacy auto-saved content may be read and cleared by the mounted effect; do not promise guaranteed erasure when browser storage is blocked. The migration-status indicator now reads the initial draft value instead of re-reading storage, and privacy copy notes shared browser-profile exposure.
4. **Unifed the standalone and PWA HTML design** with the editorial cards/arches and all seven rich sections. Restored security-branch keyboard skip links and focus, accessible mobile menu and theme states, confirmation before replacing a private reflection, question-output invalidation before download, and pagehide/BFCache clearing, all of which the earlier editorial HTML omitted.
5. **Versioned the public offline shell as v129** and rehashed five static SHA-256 asset fingerprints. Service worker still caches only four public assets; no chat, credentials, reflections, fetch answers, or server/API data is cached by this worker. The 8-file PWA ZIP excludes React, Supabase migrations and server secrets.
6. **Merged independent regression lines** rather than dropping tests: 35 additional v129 guardrail checks, editorial page/source tests, opt-in reflection storage tests, sensitive page exit checks, legacy 100-point release audit, plus security account boundary and password recovery tests. CI now requires the merged checks, a real compiled app and optional static browser tests. Protected draft deployment remains opt-in.

## Local evidence actually obtained in this run

- **294/294 dependency-free suites**, **105,006,483 / 105,006,483 reported assertions**, 154 runner processes. The vast majority of the reported assertions are synthetic/repeated property matrices. These are **not** 105 million distinct Islamic-safety audits or user sessions.
- New v129 combined guardrails **35/35**; v128 security account API runtime **85/85**; v127 account boundaries **62/62**; editorial redesign **43/43**; opt-in reflection suite **44/44**; unified seven-page content **66/66**; private page exit **39/39**; historical static release audit **100/100**.
- Actual Chromium tests of static files: v129 installable HTML **29/29** redesigned interaction checks; historical installable browser/privacy check **30/30**; standalone downloadable HTML **20/20**. These use Chromium on generated source HTML, **not the compiled React/Vite app**.
- 157 TypeScript/TSX files transpiled with no syntax diagnostics. A separate **targeted strict TypeScript check** of `src/features/account-api.ts`, its imported modules and reflection-storage policy passed using a temporary local `ImportMeta.env` declaration, which was removed and is not shipped. This is **not full application typecheck**.
- Secrets pattern scan passed (heuristic only); 18/18 release source/config checks passed. ZIP CRC validation and exact static asset SHA-256 checks passed.

## Still blocked or unverified

- `npm ci --offline --ignore-scripts`: fails `ENOTCACHED` for `yallist@3.1.1`. `npm ping` fails `EAI_AGAIN`. Therefore full `npm ci`, the full React/Vite build, application semantic typecheck and Vitest suite have **not** passed here.
- A standalone **real service-worker/cache-storage offline reload test** did not complete in this environment. Simulated cache tests and Chromium page interactions are *not* substitutes for that test or a real HTTPS Android install.
- No live Supabase Auth or PostgreSQL migration/RLS/concurrency validation; no verification of actual JWT `amr` timing or cross-account recovery against disposable staging users; no live Groq/verified Qur'an provider, live mosque timetable/feed, or approved content review.
- No remote HTTPS deployment, DNS/domain purchase/ownership, official mosque endorsement, retention-policy sign-off, privacy/security audit, accessibility audit, or independent Islamic scholar/safeguarding approval.
- The static HTML/PWA is an **offline learning demonstration**, with temporary reflection and question preparation, not live AI, account services, or mosque announcements. Avoid real personal data in unreviewed code or browser storage.

## Next genuine release gates

1. On network-enabled pinned Node 22 CI, run `npm ci`, the full TypeScript typecheck, Vitest, production build, dist audit and compiled React Chromium tests. Inspect any semantic errors before proceeding.
2. On a newly created, isolated disposable PostgreSQL/Supabase staging project, run all migrations/RLS, account A/B recovery and deletion, 5/6 throttling, fresh sign-in versus refresh `amr`, and saved-chat quotas.
3. Deploy the exact tested commit to **private HTTPS staging**; verify revision marker, production headers, CORS, real Groq and safe citation behaviour, and Android service-worker/offline behavior. Confirm operator ownership of the host and ensure no personal data goes to unreviewed endpoints.
4. Independently approve Islamic content, source provenance, safeguarding, multilingual accessibility, privacy and retention, including verified current mosque details. Do not claim endorsement or release readiness prematurely.

## Handoff

Use `Zakaria-AI-v129-COMPLETE-SOURCE.zip` as the sole editable codebase. `Zakaria-AI-v128-security-to-v129.patch` documents the change from the later security v128. `Zakaria-AI-v129-STATIC-WEBSITE.zip` deploys **only the offline preview**, while `Zakaria-AI-v129-OFFLINE-WEBSITE.html` opens directly. `Zakaria-AI-v129-ALL-IN-ONE.zip` bundles both variants and project source. The domain `zakaria.ai` is preferred but **unverified**.
