# Legacy Zakaria-AI repository reconciliation

**Working branch:** `integration/launch-candidate-20261209`  
**Purpose:** record a source-level comparison of the original `Zakaria-AI` repository against this consolidated application before any feature migration.  
**Scope:** read-only audit. This document does not merge repositories, copy legacy code, change services, or authorise deployment.

## Repository roles

- `patelumair07-del/Zakaria-AI` is the original Replit pnpm workspace. Its root build/typecheck commands run workspace scripts, and its React frontend lives under `artifacts/zakaria-ai`. Its API server lives under `artifacts/api-server` and depends on shared workspace packages such as `@workspace/api-zod`, `@workspace/api-client-react`, and `@workspace/db`.
- `patelumair07-del/Zakaria-AI-Bolt` is the consolidated React/Vite application. Its integration candidate has a root `package.json`, root `package-lock.json`, root `netlify.toml`, and a Supabase Edge Function backend. It is the canonical candidate for future hosting work.

## Legacy capabilities reviewed

### Original frontend

The original `artifacts/zakaria-ai/src/App.tsx` presents five pathways: Masjid, Islamic Learning, Tabligh & Da'wah, Rida Boys & Rida Girls, and Community. It is a single-page prototype with example prompts, a basic chat area, and prototype disclaimers.

The consolidated application has seven primary destinations and a broader set of study, Deen-practice, community, review and chat experiences. The five legacy pathways are therefore useful historical product/UX reference, but they are not evidence of a missing feature that should be copied wholesale.

### Legacy AI and knowledge implementation

The legacy API uses Express and Gemini. Its knowledge retrieval implementation:
- filters for records marked approved and with basic attribution metadata;
- uses lexical token overlap for retrieval;
- distinguishes Zakaria, general Islamic and Tabligh provenance;
- currently contains two Zakaria contact/location records;
- has empty Islamic and Tabligh knowledge modules, as documented in legacy PR #1.

Legacy PR #1 proposes source disclosure in the chat. Legacy PR #2 proposes an in-memory multi-turn chat. Both remain draft and unmerged, and their descriptions state that full build, tests and browser verification were not completed.

The consolidated application already contains a more extensive server-side source-selection and editorial-review boundary, source freshness checks, Quran/Hadith reference handling, citation safety, topic/safeguarding checks, privacy controls, and bounded multi-turn history with optional sharing. These are not equivalent runtime certifications; they are source-level observations only. Do not replace the consolidated implementation with the legacy Gemini/Express stack.

## Migration decision

| Legacy item | Decision | Reason |
|---|---|---|
| Five-pathway landing-page concepts and copy | Reference only | Consolidated app has expanded navigation and pathway coverage. Reuse individual copy only after product review. |
| Legacy Gemini/Express API | Do not port | Duplicates and conflicts with the current Supabase Edge/Groq architecture and its security boundaries. |
| Legacy knowledge retrieval helper | Do not port | Current candidate has a more demanding editorial approval, provenance and freshness gate. |
| Legacy Zakaria contact records | Do not copy automatically | They are dated records and require fresh verification against authorised official sources before any reuse. |
| Legacy source-disclosure PR #1 | Already superseded in architecture | Candidate has source-aware answer evidence and citation handling; compare behaviour in browser acceptance rather than transplanting old UI code. |
| Legacy multi-turn PR #2 | Already represented in architecture | Candidate chat accepts bounded history, applies privacy filtering and supports explicit history-sharing controls. |
| Replit workspace, mockup sandbox and shared packages | Archive/reference | They are coupled to pnpm workspace configuration and are not a drop-in Netlify app. |

## Hosting implications

The legacy repository root is not a standalone Netlify app: its root package scripts require pnpm and workspace packages. The React app is nested under `artifacts/zakaria-ai`, while the API server is another workspace artifact. Connecting this repository directly to the current Netlify project would not produce the consolidated application and would require a separate, deliberately designed deployment architecture.

The consolidated candidate's root Netlify configuration specifies:
- build command: `npm ci && npm run build`;
- publish directory: `dist`;
- Node.js: `22`.

The candidate frontend references public build-time configuration for Supabase. Public values must be treated as public and validated; provider and service-role secrets must remain server-side in Supabase Edge Function secrets. Do not put secrets in Netlify `VITE_*` variables or in source control. The exact environment-variable inventory and safe preview values must be checked against the exact candidate commit and the intended Supabase staging project before deployment.


### Environment-variable boundary identified from reviewed source

The following names were found in the reviewed frontend provider and Supabase Edge Function files. This is a source-derived inventory, not proof that the values exist in any hosted environment. Complete a whole-repository search before configuring staging.

**Netlify frontend build variables (public in the browser bundle):**
- `VITE_SUPABASE_URL` — Supabase project URL.
- `VITE_SUPABASE_ANON_KEY` — public anon/publishable key only; never a service-role key.
- `VITE_ZAKARIA_CHAT_GATEWAY` — explicit gateway mode. The source supports `public` and `staging-jwt`; do not choose the latter without a matching staging Edge Function and compatible JWT key configuration.

**Supabase Edge Function secrets/configuration (not Netlify frontend variables):**
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — privileged secret; server-side only.
- `ZAKARIA_AI_PROVIDER_KEY` — provider credential; server-side only.
- `ZAKARIA_AI_MODEL`
- `ZAKARIA_AI_ALLOWED_ORIGINS` — must explicitly allow the staging preview origin when using browser requests.
- `ZAKARIA_AI_SAFEGUARDING_CLASSIFIER_ENABLED`
- `ZAKARIA_TRUST_PROXY_IP_HEADERS`
- `SUNNAH_COM_API_KEY` — optional external hadith lookup credential.

Never copy production secrets into a preview. Use a separate staging Supabase project, separate provider credentials with a bounded budget, and a preview-specific origin allowlist. Do not make a paid AI request merely to test the static Netlify build.

## Verification boundary

This reconciliation is based on GitHub source and draft PR metadata. It is not a local build, Vitest run, live AI-provider test, browser acceptance test, RLS test, or Islamic-content review. The launch candidate remains private development / not approved for public launch.

## Next actions

1. Keep both repositories and their histories intact.
2. Finish the exact-commit environment-variable inventory for a disposable staging project.
3. Obtain Netlify's GitHub App access to `Zakaria-AI-Bolt`.
4. Create a separate Netlify preview project from `integration/launch-candidate-20261209`; do not attach the production domain.
5. Run the full build/test/browser gates and fix observed issues before any production discussion.
6. Port a legacy feature only when a concrete gap is demonstrated in the consolidated app and the port can be isolated behind tests.
