# RC101 — Zakaria AI Intelligence Transformation

**Parent:** RC100 adaptive AI response modes  
**Branch:** feature/rc101-intelligence-transformation  
**Status:** Draft implementation; build and runtime verification outstanding.

## Direction

A single coordinated milestone consolidates the planned AI, study, knowledge, language, navigation and reliability work. The visual direction takes restrained inspiration from the public Zakaria Masjid and Education Centre website: education and community focus, warm neutral surfaces, charcoal structure and the existing gold accent. This is an independent project and does not imply endorsement, ownership or committee approval.

## Implemented foundations in this tranche

- Deterministic intent suggestions surfaced inside chat as transparent on-device hints, with a source-review caution for Qur'an, hadith and local institutional requests.
- Script-level English/Arabic/Urdu/mixed-language hints surfaced in chat with explicit uncertainty; not translation or semantic language identification.
- A revision-page recall-deck builder made only from learner-supplied notes, preserving their text and provenance; it remains in-memory and is not uploaded or persisted.
- An HTTPS source-submission validation contract that always produces a pending-review record; it has no storage, approval or publishing capability.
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

**Focused verification performed:** 5/5 Node built-in tests passed against the exact four standalone TypeScript modules fetched from the RC101 branch (intent routing, substring false-positive rejection, language hints, note-derived recall cards, and review-gated HTTPS source intake). The tests ran in an isolated `/tmp/rc101-focused-check` directory on the connected Linux device; no project files or installed dependencies were changed.

**Still outstanding:** Vitest, TypeScript project typecheck, full production build, bundle/performance audits, Deno Edge Function tests, and desktop/mobile browser acceptance. GitHub Actions workflow `Zakaria AI - Real React Build Proof` ran for this head and failed in both Node 22 and Node 24 jobs. The job-log download endpoint returned `BlobNotFound`, so the failing step and cause could not be established. The local machine reported 430 MB available RAM, below the workbench's 500 MB build threshold; no install or full build was attempted. Do not treat the focused tests as a substitute for the full suite.
