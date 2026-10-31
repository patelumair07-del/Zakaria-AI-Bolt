# Zakaria AI v151 — conversation-first chat and honest student self-review

## Purpose
Make Zakaria AI feel more like a useful assistant without misrepresenting the stage of its backend or the authority of Qur'an recitation advice.

## Implemented
1. **Conversation first:** move the real React transcript above the chat composer, place the optional question-building worksheet below it, and collapse long explanatory answer-style/privacy details under native keyboard-accessible disclosure. Keep the chat-history sharing switch explicitly OFF by default and labelled in the disclosure. Existing example questions, source checks, notebook save, account/session and retry are preserved.
2. **Working Stop response control:** shown only while a real request is in flight, it aborts `AbortController`, invalidates the request generation, removes the loading message but preserves the conversation, and adds a retriable, honest "Response stopped" explanation. A late backend answer cannot be inserted after Stop. This is not streaming and cannot revoke network traffic already received server-side.
3. **Visible response status:** loading progress text without claiming the model's private reasoning or that paid Groq is enabled.
4. **Better revision:** three deterministic self-review cards for each of Hifz, Alim/Alimiyyah, Sanatayn and Qur'an/Arabic beginners. Reveal the guidance, then manually mark **Needs more practice** or **Comfortable for now**. Study topics marked for more practice reappear after unseen cards; no scoring, recitation grading, student ranking, permanent progress or network submission. Reset all local session state on course change.
5. **Responsive and accessible:** mobile single-column buttons, keyboard focus, retained forest reading theme, no new cookies/accounts/provider calls.

## Tests
- New `scripts/smoke-v151-chat-and-review.mjs` contains **46 deterministic tests**, including input cases for repeating difficult cards and reaching completion, stop-generation contract, source/privacy continuity, mocked DOM validators and responsive CSS.
- Added suite to `npm run verify:offline` and GitHub CI. Augmented **actual built React Chromium** smoke with Chat conversation-first DOM and separate `#/tab/learning-goals` student page mounting.
- Passing these is evidence of source, UI and build behavior **not** live model accuracy, payment readiness or real teacher-verified Hifz.

## Explicit limitations
- Staging Groq provider was previously intentionally disabled, and no model call or deployment was made here.
- This is not an audio tajweed grader or an actual conversation-streaming implementation.
- The separate static offline-site editions are **not** updated with these React-specific enhancements.
- The branch is a draft PR stacked on v150; do not merge, publish, spend on provider tests or claim launch approval without the user choosing to.

## Human acceptance review
Use a phone and desktop to test: ask a question, inspect transcript above composer, open settings and decide explicitly about context; start a request and stop it before completion, retry; visit Student Study Hub and review three cards, mark one Needs more practice, confirm the next round revisits it; switch course and confirm a clean session.
