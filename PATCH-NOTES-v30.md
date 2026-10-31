# Zakaria AI v30 — review-driven accessibility and interaction fixes

This increment responds to DeepSeek's v29 review for the independent Zakaria AI prototype intended for the Zakaria Masjid community in Dewsbury, West Yorkshire. It does not imply Zakaria Masjid has endorsed or approved the project.

## Fixed in the standalone HTML preview

1. Added a visually-hidden `.sr-only` utility for the dedicated screen-reader status region.
2. Added a reply token so clearing the chat invalidates an in-flight demo timeout; a stale timeout cannot repopulate a cleared chat.
3. Reworked language switching: removed the leading-space restoration bug, persisted language preference with guarded `localStorage`, restored the correct Urdu welcome after clearing chat, removed the inappropriate `aria-pressed` state, and narrowed RTL styling to translated/selected regions instead of flipping all section headings.
4. Added initial `aria-pressed="false"` state to all six learning-pathway buttons.
5. The status region now announces user questions as well as demo answers.
6. Send button is disabled while a demo reply is pending, shows “Preparing…”, and exposes `aria-busy`; attempted extra sends receive a screen-reader announcement.
7. Moved the article role and “sources not verified” label onto the actual bot answer text; reporting/copy/follow-up controls are outside the article.
8. Resets the report draft when opening the report dialog.
9. Calculates the pathway count on initial load rather than trusting hard-coded HTML text.
10. Shows a visible partial-Urdu warning while Urdu mode is active.

Additional tidy-ups: removed the dead crisis `dataset.urdu` assignment, added a subtle border to demo answers, made backdrop clicks leave the report dialog open to avoid accidental loss of a note, and clarified that report submission is not connected.

## Important limits

- The standalone HTML preview is a demo with canned replies, not a live Islamic AI service. Reports remain local and are not submitted.
- These changes are in the standalone HTML preview only. They have **not** been ported to the React/Vite application code or backend.
- Urdu translation is partial and has not been reviewed by a fluent Urdu-speaking religious reviewer. Most navigation, demo answers and safety guidance remain English; the page intentionally does not switch the entire shell to RTL.
- Crisis keyword matching is not a reliable safety classifier. A live service needs tested safeguarding, appropriate local resources, human escalation and monitoring.
- This is not an official Zakaria Masjid service and must not be presented as endorsed without formal permission.

## Checks actually performed

- Inline JavaScript syntax check with `node --check`: passed.
- ZIP integrity check: run separately after packaging.
- Full browser regression, accessibility audit, React build/typecheck, and Vitest suite: not confirmed in this increment.
