# Zakaria AI v152 — chat-first interface and safe stop controls

## What changed

This is a UX and request-lifecycle improvement to the EXISTING React app. It does not introduce a new model, remote service, or production deployment.

- Transcript appears **above** the message composer; the composer is responsive and sticky near the bottom of the chat page.
- Existing answer modes and the opt-in history-sharing switch remain available in a clearly labelled, closed-by-default settings disclosure. The summary **always shows the current answer style and whether history sharing is on**.
- Existing long-form privacy notice remains available by expanding a privacy disclosure. A short privacy warning remains visible on the chat screen.
- Example question chips now **populate an editable draft and focus the textarea** rather than automatically sending to a provider. They only appear on an empty conversation.
- When a request is pending, the interface shows a keyboard-accessible **Stop** button and honest status text. Stopping invokes `AbortController.abort()`, **increments request-generation before aborting**, releases the in-flight lock and loading state, removes the loading bubble, and provides a retryable interruption message. The original user question is preserved for retry. Late responses are ignored via the existing generation-token check.
- **Important limitation:** cancellation cannot guarantee a remote provider did not already receive or process a request; it only attempts to abort and guarantees stale results won't render.
- Exact Qur'an translation and Hadith source links, response-source labels, scholarship disclaimers, safety fallback, privacy preflight, reviewer feedback, notebook, account authentication and separate Hifz/Alimiyyah/Sanatayn study routes remain intact.

## Verification

- `npm run smoke:v152-chat-first`: 35 new offline checks for cancellation safety, suggestion draft-only handling, transcript/composer order, accessibility, consent and responsive CSS.
- Main offline verification includes all 35 tests.
- Compiled React Chromium smoke for `#/tab/chat` now checks the real composer, editable suggestions and expandable settings.
- Existing React typecheck/build and database security checks remain required.

## What is not being claimed

No live provider has been enabled, no speech recognition or Tajweed/audio scoring is implemented, no student notes are silently transmitted, and no scholarly authentication is performed by the app. Browser smoke is not a substitute for a complete human keyboard or visual accessibility audit. This is a stacked **draft PR**, not a public launch.
