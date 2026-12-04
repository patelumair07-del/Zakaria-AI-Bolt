# Student topic workbench — content and review boundary

Date: 3 December 2026

## What was added

The Student Study Hub now contains 18 practical study-method guides:

| Learning route | Guides |
|---|---|
| Hifz | Sabaq preparation; Sabqi recent revision; Manzil older revision; balanced revision planning |
| Alim / Alimiyyah | Arabic grammar lesson study; Hadith source-trail worksheet; Fiqh question preparation; Tafsir notes; lesson consolidation |
| Sanatayn | Seerah source tracing; Aqeedah lesson note organisation; Fiqh question preparation; Tafsir note structure; lesson review |
| Qur'an & Arabic beginners | Arabic vocabulary revision; Naazirah reading practice; Tajweed teacher-feedback reminders; after-class consolidation |

Each guide provides a learning outcome, three steps, a question to take to a teacher, a source boundary and a fixed study-partner prompt.

## What this content is — and is not

- These are **study-method guides**, not authored Islamic lessons.
- They do not provide Qur'an quotations, Hadith wording, authenticity grades, fiqh rulings, Aqeedah positions, Tafsir interpretations, Seerah event claims or Arabic textbook rules.
- The topic list is a set of optional learning pathways, not a Zakaria Masjid, Rida or other institution's syllabus.
- Course texts, editions, pace and learning outcomes must come from the learner's own teacher.
- Text-only AI cannot hear or assess Qur'an recitation, makharij or Tajweed.
- A fixed, bounded prompt is prepared in chat for the learner to review. It is not sent automatically. Private notes and selected sources are not inserted into the prompt.
- Topic selection is session state only. It is not stored in localStorage/sessionStorage, added to saved checkmarks or uploaded.

## Current authoritative-content gap

The Qur'an and Hadith knowledge modules remain empty. General Islamic and Worship knowledge modules also remain empty. The retrieval layer is fail-closed and only returns documents meeting its approval and provenance requirements. This work does not populate those modules or change those requirements.

Existing source-linked Tabligh and official Zakaria/Rida records are separate. They must not be used to imply that all Islamic learning content has been reviewed.

## Required process before publishing substantive religious lessons

1. Select the intended learner level and exact topic with the responsible education lead.
2. Identify the primary source, edition, translation or commentary and precise location.
3. Draft the lesson with a clear distinction between primary text, translation, commentary, explanation and learner activity.
4. Record questions of authenticity, interpretation, legal school or scholarly disagreement rather than silently resolving them.
5. Obtain review from a suitably qualified reviewer for the specific subject.
6. Record reviewer identity/role, scope, source edition, review date, corrections and approval status.
7. Keep unreviewed content visibly pending and out of any retrieval path that represents material as verified.
8. Add automated checks for provenance and workflow state, then test the learner experience in the compiled application.

A source URL or valid Qur'an reference is not proof that a quotation, translation, interpretation or Hadith attribution is correct. Automated checks cannot replace subject-matter review.

## Automated checks added

- src/features/student/topic-guides.test.ts: track coverage, guide shape, bounded prompts, cross-track isolation and review boundaries.
- scripts/smoke-v150-student-hub.mjs: source-contract checks for all topic guides and their UI integration.
- scripts/smoke-study-focus-browser.mjs: compiled React Chromium acceptance for selecting the Manzil guide, preparing its fixed prompt in Ask Zakaria AI without sending it, and returning to the Student Study Hub.
- Existing study route, storage-isolation, teacher-first and privacy tests remain in place.

## Remaining work

- Design an actual lesson-content schema with explicit subject, learner level, primary source, edition, citation location, translation/commentary metadata, reviewer record, approval state and version history.
- Create a reviewer workflow that prevents pending or rejected material entering verified retrieval.
- Only then commission and review actual Qur'an, Hadith, Arabic, Tafsir, Fiqh, Aqeedah and Seerah lesson content.
- Add source-aware exercises that ask learners to inspect assigned material rather than fabricate an answer key.
- Test live service behaviour separately from the local browser tests.

## Operational status

No mosque, school, scholar, teacher or learner was contacted. No user study was run. No provider, billing, production deployment, merge or public launch was performed. PR #42 remains draft and unmerged.


## Latest verification

- Student Study Hub source checks: 75/75.
- Full offline/mocked runner: 105,007,685 / 105,007,685 assertions across 340 suites.
- Compiled React Chromium test: guided learning journey, topic selection, fixed prompt preparation, and browser-storage invariance passed.
- Full CI run 47101793602 passed all application, PostgreSQL/RLS and static PWA jobs.
- Locked React build proof run 47101792986 passed on Node 22 and Node 24.

## Guided topic browsing — 4 December 2026

The Topic Workbench now provides Previous and Next controls for the currently selected learner track. The authored order is explicitly described as suggested browsing order only; it is not a formal syllabus, prerequisite chain or assessment sequence. Navigation cannot cross into another track, and both controls disable at the beginning/end.

The runtime guide validator now checks that the track belongs to the supported registry and applies bounded, non-empty limits to IDs, titles, outcomes, all three steps, teacher questions, source boundaries and prepared prompts. This is defensive validation for guide-shaped values; the guides remain authored local content.

Added focused Vitest cases and four source-contract checks for track isolation, both boundaries, unknown IDs, malformed guide data and accessible UI wiring. The compiled Chromium harness now exercises Next and Previous in the Hifz route and checks the first-guide boundary before preparing the existing Manzil prompt. scripts/smoke-v150-student-hub.mjs now contains 79 checks and scripts/verify-offline.mjs expects 79.

Verification status: the source files and manifest were checked against each other in GitHub. The latest GitHub Actions jobs continue to fail before executing any steps (zero step records); no passing test, typecheck, build or Chromium result is claimed for this revision.