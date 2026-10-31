# Patch notes — v26 browser-tested website preview

Date: 25 October 2026

## Issues reproduced in Chromium and fixed

- **Pathway search didn't filter cards correctly.** `.pathway { display: block }` overrode the browser's built-in hidden behaviour. Added `[hidden] { display:none!important }` and made the no-results state visible only while it is not hidden.
- **Quran/Qur’an search variants failed.** Search now normalises Unicode/diacritics and punctuation and includes each pathway slug in the searchable text.
- **Filtered-away cards could leave stale detail open.** When a selected card is filtered out, its selected state and details are cleared.
- **Unrecognised chat questions could get a general-purpose reply.** The standalone demo now fails closed for ambiguous prompts and explicitly refuses obvious unrelated-worldly queries. Personal rulings are escalated to qualified scholars; Qur’an/hadith references are not invented when source lookup is unavailable.
- **Clear chat left the draft untouched and didn't restore focus.** It now clears the current input and focuses the composer.
- **Keyboard navigation lacked a skip link.** Added a visible-on-focus “Skip to main content” link and an explicit navigation relationship for the mobile menu.
- **Search results weren't announced to assistive technology.** Added a live result count and accessible no-results status.
- **Demo limitations were only stated in general.** Added a prompt to demonstrate refusal to fabricate a Qur’an reference and clarified that replies are not source-verified.
- Improved contrast for small source/disclaimer text in the light and dark palettes.

## Verification

- Chromium 144.0.7559.96 run via Playwright with the standalone HTML loaded into a browser page.
- **34 interactive browser assertions passed**: load/structure, search matching/empty state, selected-card reset, Islamic-only demo prompts, scholar escalation, no fabricated references, text-only rendering of user input, clearing/focus, learning progress, theme state, mobile menu, in-page links and nine responsive widths from 320px to 1440px.
- **No JavaScript/console errors and zero network requests** during the test.
- Node.js inline-JavaScript syntax check passed.
- Dependency-free verification: **900/900 assertions across 38 suites**.
- TypeScript/TSX syntax scan: 87 files, zero syntax diagnostics.
- Heuristic secret scan passed; this is not a guarantee that every secret or personal datum is absent.
- ZIP integrity checked after packaging.

## Known limits

The browser environment blocks direct navigation to local files and localhost, so the browser test injects the same standalone HTML into the Chromium page instead of navigating to a deployed URL. This tests real Chromium layout and JavaScript behaviour but does not test a public deployment. The standalone page is a demo. The React/Vite production app's semantic typecheck, build, Vitest suite, Supabase/PostgreSQL integration, end-to-end auth, live mosque-source refresh and independent religious/privacy/safeguarding reviews remain separate release gates.
