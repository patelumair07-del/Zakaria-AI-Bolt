# Zakaria AI v116 — canonical from v115

## Purpose
Make a genuinely downloadable, browser-openable, self-contained offline edition while retaining the canonical React source and all seven main pages. Previous sandbox links to nested project folders could lead to a misleading **library file not found** error in some clients. This release provides simple root-level standalone HTML and ZIP files and usage instructions. This does not fix ChatGPT's client-side attachment service.

## Changes
- `downloadable-website/index.html`: one-file offline webpage with embedded logo, CSS, JavaScript and zero npm dependencies.
- In-memory reflection editor with explicit plain-text download, clear, prompt choice and character count.
- Seven-day study checklist with on-page progress and reset; not a measure of anyone's faith.
- Question-preparation utility (no AI answers and no sending of question text).
- Curated offline Explore/Start Here links, original seven top-level pages, more explicit source/visitor disclaimers.
- No localStorage, cookies, external asset loads or backend calls; simple CSP restricts network connects.
- Navigation announcement and keyboard focus improvements.
- Distribution: direct HTML and a small ZIP with `index.html` and README, plus complete canonical source ZIP.

## Important distinctions
The offline edition is **not** the React web app, is **not hosted**, and cannot provide Groq responses, Supabase accounts, mosque timetable or notices. The React build remains blocked by missing npm dependencies in this environment; production launch readiness is not improved by packaging this preview.

## Verification
Verified in this container:
- `node scripts/smoke-v116-downloadability.mjs`: **39/39** static source and offline-isolation contract checks.
- `node scripts/smoke-v116-downloadable-website.mjs`: **20/20** interactions in actual Chromium, with the self-contained HTML inserted into an isolated browser tab (including navigation, theme, reflection, planner, question preparation and private-data clearing). These are **not** tests of compiled React.
- Full `verify:offline`: **275/275 suites and 105,005,672/105,005,672 assertions**, including repeated synthetic cases.
- `syntax:scan`: **154 TypeScript/TSX files** transpile; `scan:secrets` passes; `verify-v94-release-config.mjs`: **18/18** passes.
- Direct `file://` navigation was blocked by this sandbox's browser security policy, so opening a real downloaded HTML file from the filesystem could **not** be tested here. It should be opened with a browser on the user's own device after extraction.
- `npm ci --offline` still fails due to missing `yallist@3.1.1` tarball. No real React/Vite build, live database, Groq, or deployed HTTPS staging test has passed.
- ZIP files were made with compression and checked by ZipFile `testzip()` and by SHA-256 checks of extracted `index.html` against the canonical standalone file.

### Planning metrics
- IP 98.0% (planning estimate, +0.1pp from v115); PLR 55.5% (unchanged).
- **Not public-launch ready**. No verified public web link was created. Canonical lineage v115 -> v116; do not edit an earlier source branch.

### Download workaround (not a platform fix)
The ZIP and direct HTML are intentionally generated at `/mnt/data` root for straightforward current-reply links. This does not change the ChatGPT app's library/attachment backend. If a user still sees “library file not found”, downloading the ZIP through ChatGPT web/desktop and opening its `index.html` is the fallback.
