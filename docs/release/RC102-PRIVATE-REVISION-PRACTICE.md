# RC102 — Private Revision Practice Studio

**Parent:** RC101 Intelligence Transformation  
**Branch:** `feature/rc102-revision-practice-studio`  
**Status:** Draft implementation; full build and runtime verification outstanding.

## Learner experience

The revision deck now runs as a guided practice session rather than rendering every note at once.

- Learner-provided notes are split into a maximum of 20 recall items.
- Each prompt uses a short cue from its own source note.
- The full source note is hidden until the learner chooses to reveal it.
- Previous/next navigation, shuffle, restart and a completion state are available.
- A progress indicator tracks the active card.
- If the learner edits the title or notes after generating a deck, the interface warns that the current deck reflects the earlier snapshot.
- The session is explicitly not a mastery score or teacher assessment.

## Data and religious-content boundaries

- Notes and deck state exist only in React component memory.
- No localStorage, network, AI provider, analytics or server calls are introduced.
- Leaving or refreshing the page clears the session.
- The feature only rearranges and cues learner-provided text. It does not author religious answers, citations, rulings, hadith grades or syllabus material.
- Existing saved-data schemas and route identities are unchanged.

## Verification record

- Added regression coverage for source-text provenance, cue creation, the 20-card cap, and invalid/oversized notes.
- GitHub React Build Proof currently fails before any job steps begin. Both matrix jobs have `runner_id: 0`, no step records and no retrievable logs; the log endpoint returns `BlobNotFound`. The underlying runner failure remains unconfirmed.
- RC44 full acceptance and RC90 Windows fallback were skipped by their workflow conditions.
- The connected Linux test device was offline during this tranche.
- Full Vitest, TypeScript typecheck, production build, desktop/mobile browser interaction, accessibility and regression checks remain outstanding.

**Release decision:** do not merge or deploy until the full QA cycle completes successfully.

This is an independent Zakaria AI project. It does not imply official Zakaria Masjid affiliation, endorsement or committee approval.
