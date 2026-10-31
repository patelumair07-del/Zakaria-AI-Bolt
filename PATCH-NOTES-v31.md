# Zakaria AI v31 patch notes

This increment addresses DeepSeek’s v30 review. The edits in this patch are in the standalone HTML preview; they are not yet ported into the React/Vite application or backend.

## Fixes
- Restored the `Send ↑` label after a pending demo reply.
- Moved the partial-Urdu warning into `<main>` and made it an explicitly polite, atomic live region toggled with `hidden`.
- Truncated screen-reader announcements of user messages to 80 characters.
- Replaced the answer article’s `aria-label` with an `aria-labelledby` reference to a visually hidden introductory label while retaining answer text as article content. This still needs real NVDA/VoiceOver testing.
- Removed `aria-pressed` from the language button in the source HTML.
- Unified language preference storage under `zakaria-preview-language` remains separate from the theme key; these are intentionally distinct preference names, not functional breakage.
- Added an English-only note to demo answers when partial Urdu mode is active.
- Added a sample refusal for obvious prompt-injection / fatwa-bypass attempts. This is keyword routing only, not a robust prompt-injection defence.
- Added “I’m new to Islam” and “I’m curious about Islam” example prompts with respectful demo responses.
- Added one-line “what we will never do” boundaries in the chat trust banner.
- Removed `aria-busy` from the chat container to reduce duplicate announcements; the send button retains `aria-busy`, and the typing indicator retains `role=status`.

## Validation
Syntax check and targeted static checks were run; ZIP integrity was checked. A full browser regression, screen-reader audit, and React/Vite build/test suite have not been confirmed. The demo remains offline and uses sample replies; it is not ready for live religious use.

## Zakaria Masjid context
The project remains an independent prototype intended for possible use with the Zakaria Masjid community in Dewsbury. No affiliation, endorsement, local timetable, classes, contact details, or community data should be represented as approved without confirmation from authorised mosque representatives. The existing website link is retained but should be confirmed directly with the mosque before stakeholder publication.
