# RC103 — Revision session integrity

RC103 continues the private, user-supplied-note revision studio from RC102.

## Changes

- Progress now counts unique cards visited during the current run. Moving backwards does not reduce the count or falsely label the current position as total progress.
- Restarting a session resets navigation and viewed-card progress but preserves the learner's optional self-checks.
- A separate, clearly named **Clear self-checks** action performs the destructive reset explicitly.
- Shuffling starts a fresh viewed-card count while keeping ratings attached to their stable card IDs.
- Adds a learner-selected study-area label for Hifz, Sabqi, Manzil, Alimiyyah, Sanatayn, Naazirah, Arabic, Dawah & Tabligh, or general revision. The label is organisational only and does not imply an official syllabus or generate religious content.
- Validates the study-area value at runtime as well as in the TypeScript UI contract.
- The stale-deck warning now names study-area edits as well as note/title edits, with browser coverage for changing and restoring the selection.
- Adds regression tests for progress calculations: empty records, mismatched arrays, completed-minute totals, and task-weighted overall percentages.
- Adds a separate read-only **My learning progress** dashboard that reads the existing five local course records, summarises checked tasks and planned minutes, updates after an in-app save or cross-tab storage event, and links back to each course.
- Keeps the historical `/progress` engineering-readiness page intact; the new learner dashboard uses `/my-progress` to avoid mixing release metrics with student records.
- Browser acceptance coverage now checks backwards navigation, preserved self-checks on restart, explicit clearing, Hifz label display, rating retention against stable card identity after shuffling, malformed-record isolation, and that corrupt saved data is never overwritten.

## Privacy and religious-content boundaries

- The revision deck's notes, cards, visited state and self-checks remain in React component memory only; the revision studio does not read or write browser storage.
- The separate learner dashboard reads only the five existing local course-record keys. It performs no writes, record creation, migration, network request, upload, AI call, analytics or account persistence.
- Prompts are generic and derive no religious answer, ruling, citation, Qur'an/Hadith claim, or official syllabus.
- Self-checks remain learner reflection, not teacher assessment or a mastery score.

## Verification

The RC102 workflow reruns were retried. GitHub created fresh job IDs, but every job again completed as failure with empty step arrays. RC103 was then added to both explicit RC44 job allowlists and the PR synchronization event launched the expected Node 22, Node 24, Chromium and build-proof jobs. Those jobs again failed before exposing any steps; attempts to fetch logs returned BlobNotFound. The full build, typecheck, unit suite and Chromium acceptance therefore remain unexecuted. This is not evidence that application tests failed.

Unit coverage has been extended for the new study-area validation and learner-progress aggregation. The earlier isolated RC102 checks are not a substitute for rerunning the changed code. The full repository build, Vitest suite and Chromium browser acceptance have not executed for this latest RC103 head.

## Release boundary

Draft only. Do not merge or deploy until the full application checks execute and pass. No production site, Netlify settings, data formats, server services, AI provider or institutional settings are changed.

## Route identity and browser tabs

- RC103 adds route-specific document titles using the existing Zakaria AI identity. The home route retains the original site title; learner, revision, community, prayer, knowledge and support routes now expose descriptive browser-tab titles.
- The Learning Goals title also follows the selected course query (Hifz, Alimiyyah, Sanatayn, Naazirah / Tajweed, or Arabic foundations), so separate study tabs are distinguishable.
- The learner dashboard's overall saved-progress summary uses a polite live region so updates are announced to assistive technology without forcing focus changes.
- The learner dashboard browser acceptance asserts its exact title, selected-course title and polite live-region semantics; the RC44 all-route browser suite checks that every visited route has a descriptive Zakaria AI title and that non-home routes do not retain the generic home title.
- This is presentation/accessibility-only: no route IDs, saved data, navigation destinations or institutional claims are changed.
