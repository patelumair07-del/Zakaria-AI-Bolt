# Zakaria AI v102 — mobile/manual QA checklist

**This must be performed against a built React app, not the standalone HTML preview.** Record browser name/version, viewport size and whether each step passed.

## Mobile views

- At 375px and 390px, confirm the header brand, interface language and Browse pages button can be reached without horizontal page overflow.
- Click Browse pages; 6 titled groups and all 24 links are reachable. Scroll inside the menu; header stays accessible.
- Confirm the current page is highlighted; click a link and verify the menu closes while the matching full page appears.
- Press Escape while open; menu closes and keyboard focus returns to Browse pages.
- Tap inside the menu on a link; it must navigate (no premature pointerdown dismissal). Tap outside the header; menu closes without route changes.
- Use browser Back/Forward and old direct `#chat` links. Menu state should not become stuck; route should restore correctly.
- At 761px or wider, original grouped desktop nav should appear and mobile menu should be dismissed.

## Accessibility and privacy

- Press Tab from top of the page to reveal **Skip to main content**. It must focus the main landmark **without** replacing `#/tab/...` with `#main-content`.
- Confirm each route updates `document.title` and announces the page label in the live region.
- Navigate away from a draft chat and back; typing state should remain, while sending older chat history should still be **off by default**.
- Check keyboard arrows/Home/End in the desktop tab row, zoom at 200%, and reduced-motion preference.
- Test with a screen reader; manual accessibility review remains mandatory even when script checks pass.

## Backend and religious review

- Confirm missing live Supabase/Groq configuration causes an explicit error, not a fabricated answer, in production mode.
- Verify live mosque announcements are labelled unverified until approved; never use invented prayer times.
- Verify citation accuracy and scholar-escalation wording independently before public access.
