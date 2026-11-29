# RC102 — Private Revision Practice Studio

**Parent:** RC101 Intelligence Transformation  
**Branch:** `feature/rc102-revision-practice-studio`  
**Status:** Draft implementation; full build and runtime verification outstanding.

## Learner experience

The revision deck runs as a guided practice session rather than rendering every note at once.

- Learner-provided notes are split into a maximum of 20 recall items.
- Prompts ask the learner to recall the key idea without exposing the note's opening words.
- The full original note is hidden until the learner chooses to reveal it.
- Previous/next navigation, shuffle, restart and a completion state are available.
- An optional three-way self-check lets the learner mark a card for review, nearly recalled or recalled.
- A session summary counts those self-reported labels and unrated cards.
- If the learner edits the title or notes after generating a deck, the interface warns that the current deck reflects the earlier snapshot.
- Self-checks are not grades, objective mastery measurements or teacher assessments.

## Data and religious-content boundaries

- Notes, deck state and self-checks exist only in React component memory.
- No localStorage, network, AI provider, analytics or server calls are introduced.
- Leaving or refreshing the page clears the session.
- The feature only splits and presents learner-provided text. It does not author religious answers, citations, rulings, hadith grades or syllabus material.
- Existing saved-data schemas and route identities are unchanged.

## Verification record

- Added unit regression coverage for source-text provenance, prompts that do not reveal note content, the 20-card cap, invalid/oversized notes and self-check summaries.
- Added a Chromium browser acceptance script covering the revision flow at 320px, 390px and 1280px in light and dark modes, including source reveal, self-checks, completion, restart, stale-source warnings, regeneration, shuffle, storage immutability, external-request blocking and horizontal overflow.
- Updated RC44 workflow conditions so this branch is eligible for full build and browser acceptance. This corrects a previous branch allowlist that silently skipped RC102.
- GitHub React Build Proof continues to fail before any job steps begin. Both matrix jobs report `runner_id: 0` and empty step records; no usable logs are available.
- RC44's branch allowlist has been corrected so RC102 is eligible. Its latest run created the three expected jobs (Node 22, Node 24 and Chromium), but all three failed before runner allocation with `runner_id: 0` and empty step arrays. The jobs did not execute application code or tests.
- RC90 Windows fallback remains skipped by its workflow conditions.
- An isolated local TypeScript check of the recall helper passed, and 11 direct behaviour assertions passed (deck creation, non-leading prompts, source provenance, 20-card cap, invalid inputs and self-rating summaries).
- The new Chromium acceptance script passed Node's syntax check. This is only a script syntax check, not a browser run.
- The connected Linux test device is currently offline. Full repository Vitest, React typecheck, production build, actual Chromium interaction, accessibility and full regression checks remain outstanding.

**Release decision:** do not merge or deploy until the full QA cycle completes successfully.

This is an independent Zakaria AI project. It does not imply official Zakaria Masjid affiliation, endorsement or committee approval.
