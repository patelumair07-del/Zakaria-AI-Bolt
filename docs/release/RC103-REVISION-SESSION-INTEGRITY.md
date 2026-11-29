# RC103 — Revision session integrity

RC103 continues the private, user-supplied-note revision studio from RC102.

## Changes

- Progress now counts unique cards visited during the current run. Moving backwards does not reduce the count or falsely label the current position as total progress.
- Restarting a session resets navigation and viewed-card progress but preserves the learner's optional self-checks.
- A separate, clearly named **Clear self-checks** action performs the destructive reset explicitly.
- Shuffling starts a fresh viewed-card count while keeping ratings attached to their stable card IDs.
- Adds a learner-selected study-area label for Hifz, Sabqi, Manzil, Alimiyyah, Sanatayn, Naazirah, Arabic, Dawah & Tabligh, or general revision. The label is organisational only and does not imply an official syllabus or generate religious content.
- Browser acceptance coverage now checks backwards navigation, preserved self-checks on restart, explicit clearing, and Hifz label display.

## Privacy and religious-content boundaries

- Notes, cards, visited state and self-checks remain in React component memory only.
- No localStorage, network request, upload, AI call, analytics, or account persistence is introduced.
- Prompts are generic and derive no religious answer, ruling, citation, Qur'an/Hadith claim, or official syllabus.
- Self-checks remain learner reflection, not teacher assessment or a mastery score.

## Verification

The RC102 workflow reruns were retried. GitHub created fresh job IDs, but every job again completed as failure with empty step arrays. RC103 was then added to both explicit RC44 job allowlists and the PR synchronization event launched the expected Node 22, Node 24, Chromium and build-proof jobs. Those jobs again failed before exposing any steps; attempts to fetch logs returned BlobNotFound. The full build, typecheck, unit suite and Chromium acceptance therefore remain unexecuted. This is not evidence that application tests failed.

Local isolated checks from RC102 remain limited to the earlier helper TypeScript check, 11 direct behaviour assertions and browser-script syntax check. RC103 has not yet had a full repository build or real browser run.

## Release boundary

Draft only. Do not merge or deploy until the full application checks execute and pass. No production site, Netlify settings, data formats, server services, AI provider or institutional settings are changed.
