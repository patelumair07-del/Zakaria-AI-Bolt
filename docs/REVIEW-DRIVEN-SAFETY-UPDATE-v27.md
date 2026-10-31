# Zakaria AI v27 — review-driven safety and trust update

## Changes based on reviewer feedback
- Added a consolidated “How this AI works — and its limits” section covering demo mechanics, source verification, human review, data handling and child safeguarding.
- Moved explicit independent/non-affiliation wording directly beside the chat composer.
- Added per-bot-message labels and a visible “Sources: none verified in this preview” slot to avoid implying evidence that was not retrieved.
- Added per-answer report controls. Reports are deliberately local-only and are not sent to a real reviewer; this is clearly stated in the UI.
- Added UK crisis signposting for self-harm, immediate danger and domestic abuse, with links to official/recognised services. The preview explicitly says it is not monitored.
- Added copy-answer action, respects `prefers-color-scheme` on first load, and includes a no-JavaScript fallback.
- Kept the prototype's non-affiliation, no-live-AI and no-live-mosque-data disclaimers.

## Verification boundary
This is still a standalone HTML demo, not the React app or live service. Crisis routing uses simple keyword matching and may miss or misclassify messages; it must not be relied on as a safety system. Report drafts do not reach a human. Sources are not retrieved or verified. No approved retention policy, age verification, consent workflow, scholar review or official mosque authorisation is represented. Do not launch to the community based on these demo changes alone.
