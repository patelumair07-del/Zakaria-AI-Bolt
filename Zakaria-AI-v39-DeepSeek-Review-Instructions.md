# Independent review — Zakaria AI v39

This is an independent prototype intended for the Zakaria Masjid community in Dewsbury, West Yorkshire. It is not mosque-approved or endorsed. Please inspect the actual React/Vite source project and the standalone preview separately.

## New in v39
1. `src/components/DeenPracticeTools.tsx` adds a local dhikr counter, daily intentions checklist, and private reflection field.
2. `src/App.tsx` mounts the feature in the real React application.
3. `src/styles/global.css` contains responsive and focus styling.
4. `Zakaria-AI-Website-Preview-v39.html` contains a separate interactive static demo version.
5. `scripts/smoke-deen-practice-tools.mjs` and `scripts/smoke-preview-deen-tools.mjs` are dependency-free source/markup assertions.

## Please test
- Run `npm ci`, then `npm run typecheck`, `npm test`, and `npm run build`. Record actual command output; do not infer success from syntax scans.
- Run `npm run verify:offline` and confirm the expected suite counts.
- In a browser, try all dhikr options, increment/reset, check/uncheck checklist items, date rollover, write/clear reflection, reload and inspect persistence, then test with browser storage disabled.
- Test mobile widths, keyboard-only navigation, screen reader announcements, Arabic text rendering, and high-contrast mode.
- Check whether the local reflection storage disclosure is sufficient, whether reset actions need confirmation, and whether the daily rollover logic behaves correctly across midnight and timezone changes.
- Verify no data is sent over the network by these tools.

## Required response format
For every issue: severity, exact file and line/component, reproducible steps, expected vs actual behaviour, proposed patch, and test that would prevent regression. Distinguish source inspection from commands actually run. Do not make unrequested edits to unrelated files. Suggest changes; do not silently treat religious-content choices as approved.

## Non-negotiable scope
- The assistant must remain restricted to Islam/Deen-related questions.
- No invented Zakaria Masjid details, prayer times, events, Qur'an verses, hadith or citations.
- Separate verified local mosque information from general Islamic learning.
- No claim to be an Imam, Mufti, scholar or human; refer personal rulings to qualified scholars.
- Do not represent this as mosque-endorsed without written authorisation.
