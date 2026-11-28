# RC101 — Zakaria AI Intelligence Transformation

**Parent:** RC100 adaptive AI response modes  
**Branch:** feature/rc101-intelligence-transformation  
**Status:** Draft implementation; build and runtime verification outstanding.

## Direction

A single coordinated milestone consolidates the planned AI, study, knowledge, language, navigation and reliability work. The visual direction takes restrained inspiration from the public Zakaria Masjid and Education Centre website: education and community focus, warm neutral surfaces, charcoal structure and the existing gold accent. This is an independent project and does not imply endorsement, ownership or committee approval.

## Implemented foundations in this tranche

- Deterministic intent suggestions for source requests, Hifz, Arabic vocabulary, quizzes, revision, comparison, explanations and local institutional information.
- Script-level English/Arabic/Urdu/mixed-language hints with explicit uncertainty; not translation or semantic language identification.
- Recall-card decks made only from learner-supplied notes, preserving their text and provenance.
- HTTPS knowledge-source intake that always produces a pending-review submission; no automatic approval or publication.
- Clearer page-title navigation tabs using existing route identities, responsive overflow and touch-sized mobile links.
- Existing gold/charcoal/warm-neutral identity retained and refined.

## Safety and release boundaries

- No invented Qur'an or hadith evidence, rulings, official timetables or local announcements.
- Source-sensitive and local institutional requests are flagged for reviewed-source handling.
- User-supplied notes remain the sole source for generated recall cards.
- No saved study data is transmitted or modified by these helpers.
- No credentials, provider activation, billing, database migration, Edge Function deployment, merge or production deployment.
- No claim of official Zakaria Masjid affiliation or authorisation.

## Verification still required

Run Vitest, TypeScript, the full production build and bundle/performance audits; run Deno tests for the Edge Function; then inspect desktop/mobile browser navigation, keyboard operation, route preservation, theme contrast and existing storage flows. The GitHub source commit alone is not evidence that those checks passed.
