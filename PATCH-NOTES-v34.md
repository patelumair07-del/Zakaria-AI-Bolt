# Zakaria AI v34 — reliability follow-up

This release continues the feature freeze and addresses concrete items from the v33 source review.

## Changes

1. Expanded `.env.example` to include the browser-visible Supabase URL/anon key, timetable endpoint, and server-side Edge Function settings: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ZAKARIA_AI_PROVIDER_KEY`, `ZAKARIA_AI_MODEL`, `SUNNAH_COM_API_KEY`, `ZAKARIA_TRUST_PROXY_IP_HEADERS`, and `ZAKARIA_AI_SAFEGUARDING_CLASSIFIER_ENABLED`. Values are placeholders only. Server secrets must be configured in Supabase and must never be placed in `VITE_*` variables.
2. Added a synchronization-in-progress state and in-flight guard to the Jama'at dashboard, preventing concurrent manual retries and timer refreshes. The retry button disables and changes label while a request is active.
3. Expanded deterministic domestic-abuse matching for “my husband won't let me go out” and equivalent “will not” phrasing. This remains keyword-based triage and is not a substitute for human safeguarding review.
4. Reduced repeated wording in the demo fallback: the hook adds the live-AI-offline notice and relies on the demo provider's existing prototype disclaimer for the rest.
5. Added `smoke:chat-retry-decision`, a source-level guard for the retry decision reuse and reset behaviour.

## Verification actually performed in this workspace

- `node scripts/verify-offline.mjs`: passed **903/903 assertions across 39 dependency-free suites**. This is not the Vitest suite or full release gate.

- `node scripts/syntax-scan.mjs`: passed; 87 TypeScript/TSX files transpiled with zero syntax diagnostics.
- `node scripts/smoke-website-preview.mjs`: passed 31/31 assertions.
- `node --experimental-strip-types scripts/smoke-dashboard-engine.mjs`: passed 15/15 assertions.
- `node --experimental-strip-types` direct check of the domestic-abuse phrases: all three tested phrases returned the domestic-abuse fixed response.
- Full `npm test`, `npm run typecheck`, and `npm run build` were not run because project dependencies are not installed in this workspace.
- PostgreSQL migrations, Supabase staging, real browser and screen-reader checks were not run.

## Known limitations / blockers

- The retry guard is a source-level assertion, not a dedicated rendered-hook test. Add a true hook test when a suitable React testing harness is available.
- Safeguarding classifier and proxy trust flags intentionally remain false in the template; configure and verify them in staging before any pilot. Never set proxy trust true without confirming the hosting proxy behaviour.
- Urdu is not implemented in the React app; the standalone preview labels its Urdu toggle as preview-only.
- No scholar, safeguarding, privacy, or mosque-authorised sign-off is represented by this source package. No official Zakaria Masjid endorsement is implied.
