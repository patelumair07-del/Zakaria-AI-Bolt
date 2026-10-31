# Website browser QA — v26

## Target

Standalone `Zakaria-AI-Website-Preview.html`, not the React/Vite application and not a deployed URL.

## Browser setup

- Chromium 144.0.7559.96 (Debian 13 build), headless.
- Playwright.
- HTML loaded through `page.set_content` because direct `file://` and localhost navigation is blocked in this environment. JavaScript ran in Chromium; no external assets are used.
- Reduced motion enabled for the run.

## Browser assertions (34 passed)

1. Correct document title and successful render.
2. Seven main sections and six pathways present.
3. No horizontal overflow on initial desktop render.
4. Keyboard focus reaches the skip-to-content link first.
5. Search `quran` returns only the Qur’an pathway.
6. Search `Qur’an` returns only the Qur’an pathway.
7. Search `dawah` returns the community pathway.
8. Unknown search shows an actual empty state.
9. Clearing search restores all six pathways.
10. Filtering away a selected pathway clears stale detail and pressed state.
11–17. Chat demo behaviours: salah, worldly weather, personal fatwa/divorce escalation, maths/unknown refusal, Qur’an/hadith source refusal, dawah prompt, and Musa prompt.
18. Qur’an source-safety chip uses a no-fabrication response.
19. XSS-style user content is rendered as text rather than markup.
20. Clear chat resets conversation and draft, and restores focus to the input.
21. Progress updates to 3/3 and the accessible progress value matches.
22. Theme toggle updates both CSS state and `aria-pressed` in both directions.
23–31. No overflow at 1440, 1365, 1024, 850, 768, 460, 390, 375 and 320 pixels.
32. Mobile menu opens, updates `aria-expanded`, and closes after following a link.
33. All in-page links reference existing element IDs.
34. No JavaScript/console errors and no network requests were observed.

## Other checks

- Website static smoke suite: 31/31.
- Full dependency-free verification: 900/900 assertions across 38 suites.
- Inline JavaScript: `node --check` passed.
- TypeScript/TSX syntax scan: 87 files, zero syntax diagnostics.

## Defects found and fixed

- CSS overrode the browser's default hidden state, so card filtering was visually broken.
- Search did not normalise Qur’an punctuation and apostrophes.
- Empty state was not reliably shown.
- Selected detail remained open after a filter hid its selected card.
- Unknown prompt `What is 2+2?` received a general-purpose fallback answer despite the strict Islam/Deen-only intent.
- Clear chat did not clear the draft or return keyboard focus.
- No skip link existed; search and mobile-menu status had accessibility gaps.

## Limitations

Manual browser tests are not a persistent CI browser suite. They test this local standalone preview, not the React/Vite application. The full application build and backend still require successful dependency installation and real integration tests. No claim is made that this preview has been reviewed or endorsed by Zakaria Masjid or by religious, privacy or safeguarding reviewers.
