# Independent review instructions — Zakaria AI v36

Please review **two separate deliverables**:

1. The complete source-code ZIP (`Zakaria-AI-Bolt-v36-review-pack.zip`). Inspect the React/Vite source, Supabase Edge Functions and migrations, environment example, safety/topic-scope rules, source attribution/citation handling, saved-chat/account deletion paths, rate limiting, and test scripts. Do not treat Markdown source bundles as a runnable project.
2. The standalone HTML website preview (`Zakaria-AI-Website-Preview-v36.html`). Open it in a browser and review the rendered preview independently from the source. State whether it actually runs, what interactions you tried, and any limitations caused by being a standalone mock/preview. Do not infer the live React app behaves identically from the HTML preview.

If the ZIP cannot be opened, use `Zakaria-AI-v36-Source-Code-Review.md` as a fallback source-reading aid; it is not a replacement for executing the project. If the HTML file cannot be uploaded, use the same HTML content saved as `Zakaria-AI-Website-Preview-v36-source.txt`.

## Required review format

- List every file/artifact you actually opened and the commands/tools you actually executed.
- Separate **verified**, **source-only inference**, **not tested**, and **blocking** findings.
- Report reproducible issues with filename, function/component, impact, and a concrete fix.
- Check the strict Islam/Deen-only topic boundary and whether unrelated worldly requests are redirected.
- Check that local Zakaria Masjid details are not invented, and are distinguished from general Islamic information. Flag any unsupported prayer time, announcement, contact detail, Qur'an verse, hadith, or citation.
- Check that the assistant never represents itself as an Imam, Mufti, scholar, or human and escalates personal rulings to qualified scholars.
- Review Qur'an/hadith provenance, citation validation, provider-response validation, prompt injection, safeguarding, privacy disclosures, rate limiting, proxy trust, saved conversations, and account deletion.
- Review `.env.example` and confirm server secrets are not named with `VITE_` prefixes. Do not request or expose real secrets.
- Review the dashboard's initial loading status and last-checked state for truthful, accessible announcements.
- Check the standalone preview for misleading claims: it must not imply live backend connectivity, real authentication, official mosque endorsement, or production readiness unless demonstrably true.
- If you propose changes, provide a patch/diff or precise file-by-file edits and explain the reason. Do not silently rewrite the app or claim changes were applied.

## Current verification caveat

The maintainer's recorded v35 checks were 908/908 dependency-free assertions across 39 suites, a syntax-transpile scan of 87 TypeScript/TSX files, and a heuristic secret scan. `npm ci` timed out in that environment. These are **not** evidence that semantic TypeScript checking, full Vitest, production build, PostgreSQL migrations, Supabase staging, real browser/mobile testing, or screen-reader testing passed. Re-run the relevant checks in your environment and report exact outcomes. Do not upgrade any blocked check to PASS without executing it.

## Release boundary

This is an independent prototype, not an officially endorsed Zakaria Masjid service. Do not recommend a public/community pilot until dependency-backed typecheck/tests/build, disposable PostgreSQL migration tests, non-production Supabase auth/saved-chat/deletion/rate-limit/proxy checks, browser and accessibility testing, and documented qualified-scholar, safeguarding, privacy/data-protection, and authorised mosque review are complete. Urdu is not implemented in the React app; any Urdu toggle in the standalone preview must be described as preview-only.
