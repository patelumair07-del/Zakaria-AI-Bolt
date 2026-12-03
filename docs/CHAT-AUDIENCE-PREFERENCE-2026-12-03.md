# Chat audience preference — 3 December 2026

## Change

Ask Zakaria AI now exposes an optional audience-presentation selector inside the existing chat settings:

- General explanation / no age tailoring
- Children 5–12 — adult-supported explanation
- Teens
- Youth
- Adults
- Middle-aged
- Elderly

This uses the existing Edge Function audience categories and system-prompt adaptation. It does not create new age bands or collect exact age.

## Preference and privacy rules

- The selector is a presentation preference, not identity or age verification.
- Only the broad category is included in the existing chat request field `audienceCategory`; exact age is never sent by this control.
- The selector is session-only. It is not saved to browser storage or written to the account profile.
- An existing account age category supplies the default. A chat-only override can be selected, including an explicit general-answer override.
- The chat-only override resets when the authenticated account identity changes.
- The existing account profile continues to control Daily Deen's age-group reflection independently.
- The children option is labelled adult-supported. Under-13 account profiles remain paused; children should use the service with a responsible adult.
- The control is disabled while a response is in flight. No request is sent merely by changing the selector.

## Verification added

- Unit tests cover profile default, chat override, explicit general override, valid categories and rejection of exact-age or malformed values.
- The existing compiled React Chromium chat disclosure test now opens the native chat settings and checks the guest default, child audience option, and age-privacy disclosure without submitting a prompt or contacting an AI provider.

## Not yet verified

The current CI runner problem prevents claiming that the new unit and browser tests have passed. Current-head TypeScript, Vitest and real-browser execution remain required.
