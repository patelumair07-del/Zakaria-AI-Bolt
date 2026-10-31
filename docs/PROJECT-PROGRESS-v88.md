# Zakaria AI v88 — Qur'an source-first answers and safer quote handling

**Date:** 29 October 2026  
**Base:** Complete Zakaria AI v87 ZIP.  
**Focus:** Safety, accuracy and transparency of the live Islamic-answering path, not superficial feature count.

## Actual changes made

1. **Deterministic source-first English translation:** A plain request such as `Show me Qur'an 2:255` first retrieves the configured `en.sahih` translation from `alquran.cloud` through the Edge Function. After response and edition validation, it returns that exact translation with the surah/ayah, edition and canonical source URL, **without invoking Groq**. This route works without a Groq key, but still requires a functioning Supabase function, request protection and Qur'an lookup.
2. **Invalid reference guard:** `Surah 2 verse 999`, `114:7`, `ayah 0 of Surah 2`, and other clearly invalid ranges receive a fixed error before any language-model call. Previously the basic reference parser returned `null` and could leave such a question to the generative path.
3. **Multiple-reference guard:** A request for two distinct Qur'an references is asked to provide one verse at a time. No silent first-verse retrieval or model fabrication of a second verse.
4. **Better natural language parsing:** The shared parser now supports `ayah 255 of Surah 2` / `verse 1 in Surah 114`, with the original 2:255 and Surah 2 verse 255 formats retained. The same parser remains shared between frontend tests and the Edge Function.
5. **Arabic/audio source boundary:** The configured verse endpoint provides only an English translation. A specific-verse request for Arabic original, audio/recitation or transliteration now receives a fixed explanation and recommendation for an authenticated mushaf or trusted recitation source. It does not run a language model to invent unsupported text. This is a limitation of the current lookup, not a claim that Arabic sources cannot be added later.
6. **Attributed quotation cross-check:** Some model-generated quotations attributed to Allah or the Qur'an are now rejected unless their exact wording occurs in the server-retrieved translation for the requested verse. With no translation, such attributed quotes are rejected. The entire draft is replaced, not merely annotated. This is a **narrow mechanical safeguard**; it does not prove the correctness of unquoted paraphrase, tafsir, or every possible quotation format.
7. **Visible onboarding:** Added a direct-translation example prompt and a short explanation in chat guidance distinguishing retrieval from religious interpretation or source authentication.
8. **Real handler mock tests:** Created a Node `vm` harness that compiles and executes the actual Supabase Edge request handler using mocked network calls, proxy identifier, rate-limit RPC, and provider. Tests check source-only calls, no-provider operation, invalid/multiple refs, Arabic/recitation refusal, citation fallback, upstream errors, and 429 rate limiting. It is *not* a real Supabase staging test.

## Validation evidence

- New pure-function/source-contract tests: `scripts/smoke-v88-quran-answer-integrity.mjs` — **95/95** checks.
- New mocked Edge HTTP routing tests: `scripts/smoke-v88-mocked-edge-routing.mjs` — **51/51** checks.
- Full offline verification: **10,003,011/10,003,011 assertions across 102 suites** (`/mnt/data/zakaria-v88-offline.log`). The majority of this count comprises repeated numerical/property combinations; it is not 10 million independent doctrinal or end-to-end tests.
- TypeScript syntax transpilation: **122 TS/TSX files**, no syntax diagnostics.
- Focused semantic TypeScript check of `quran-answer-integrity.ts` and `quran-reference.ts`: passed using globally installed `tsc`.
- Heuristic secrets scan: passed. This is not a comprehensive security audit.
- Full build: **not achieved**. `npm ci --offline --ignore-scripts` fails because `yallist@3.1.1` is absent from the offline cache. No verified `npm ci`, Vitest run, real Vite bundle, real browser run, live Supabase RLS test, real network retrieval, staging deployment or scholarly review is claimed.

## Estimated progress (not an automatic measurement)

- Implementation completeness: **89.6%**, previously 88.9% in v87. This reflects improvements in the reliability of a central chatbot pathway and local verification, not merely counting files.
- Production launch readiness: **52.0%**, unchanged. Real hosting and migration/security tests, live source checks and authorisation are still unverified.

## Critical outstanding work

1. On a networked development or CI machine, run `npm ci`, `npm run build`, `npm test`, `node scripts/audit-production-dist.mjs`, and browser integration tests. Resolve all failures rather than treating these offline results as launch evidence.
2. Run migrations and PostgreSQL RLS tests against a disposable and then private staging database, including cross-account isolation and reviewer permissions.
3. Deploy the frontend and Edge Functions to HTTPS staging; check live source retrieval and error paths, Groq responses, prayer-data availability, age gating, and log/secret hygiene.
4. Obtain qualified Islamic/source review, safeguarding review, permission to use local institutional information, and explicit authority before suggesting mosque endorsement or official timetables.
5. For broader Qur'an support, add an independently vetted Arabic mushaf source and proper audio/transliteration verification rather than using an English translation to generate them.

## Scope statement

Zakaria AI remains an **independent, Deen-only educational AI companion**, not an Imam, Mufti, official mosque representative or emergency service. It must not fabricate Qur'an/hadith citations, local schedules, events, authorities or personal fatwas.
