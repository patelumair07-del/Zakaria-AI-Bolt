# Zakaria AI website preview — v25

## What changed

- Refined the hero into a responsive split layout with a clear product-purpose panel.
- Added an interactive three-step learning journey with accessible progress indication. Progress is in-memory only and resets when the page is refreshed.
- Added searchable learning pathways and an explicit no-results state.
- Added a manual light/dark theme toggle; theme preference is not persisted.
- Improved the chat header, clear-chat action, responsive spacing, focus-visible states, and reduced-motion support.
- Kept the demo boundary prominent: no live AI, account, timetable, or mosque data is connected.
- Kept demo answers clearly illustrative and restricted the sample chat to Islam/Deen-related questions; personal rulings are referred to qualified scholars.

## Validation

- Standalone JavaScript syntax checked with Node.js `--check`.
- `scripts/smoke-website-preview.mjs` provides static checks for key layout, privacy, accessibility and disclaimer requirements.
- Existing offline application suite should be run separately; it does not prove this standalone HTML renders correctly in every browser.
- A headless Chromium launch was attempted in this environment but timed out during browser startup, so interactive browser rendering remains unverified here.
- The React/Vite production build, live AI integration, mosque-source integration, database tests and independent religious/privacy/safeguarding review remain separate gates.

## Run the preview

Open `Zakaria-AI-Website-Preview.html` directly in a modern browser. It does not need npm or a web server. Do not enter private information; the preview is a demo, not a connected or endorsed mosque service.
