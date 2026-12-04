# Tabligh Learning Path — 3 December 2026

## What changed

Explore now contains an interactive source-linked learning view with two deliberately separate tracks:

1. The Six Points of Tabligh — six topics in the existing source-record order: Imaan/Kalimah, Salah, Ilm and Dhikr, Ikram-ul-Muslimeen, Ikhlas-e-Niyyat, and Da'wah and Tabligh.
2. The Five Masjid A'maals — five topics in the existing source-record order: monthly jamaat, weekly Umumi Gasht, daily Ta'leem, daily Da'wah effort, and daily Mashwara.

The UI reuses the existing shared knowledge records rather than duplicating lesson text. It shows the source title, source link and source-check date when present. The learner can switch framework and move through topics without sending anything automatically or saving progress. A fixed topic-specific study prompt can be prepared in Ask Zakaria AI; it opens the existing chat in Study together mode with history sharing OFF, and the user must review and press Send themselves. The retrieval layer recognises the common Dawat-e-Illallah / Daawat e Illallah transliterations for the sixth-point source record.

## Important boundaries

- These are Tablighi Jamaat educational frameworks, not the Five Pillars of Islam.
- The Five Masjid A'maals are organisational practices in a movement framework; programme targets are not presented as universally binding religious obligations.
- The component does not claim that Zakaria Masjid currently runs a particular jamaat, gasht, ta'leem or mashwara schedule.
- It does not introduce Tafrigh-e-Waqt as a canonical seventh point. The source-linked framework record lists six points; any additional personal planning theme must be labelled separately and reviewed before inclusion.
- Source-linked does not mean scholarly endorsement, mosque endorsement or a qualified editorial approval. This feature is an educational navigation layer, not a fatwa or approved syllabus.
- No account data, personal notes, browser storage, provider calls or server writes are used.

## Verification added

`src/features/tabligh/learning-path.test.ts` checks:
- Six-point order and exact six topic identities.
- Five-A'maal order and separation from the Six Points.
- Presence of source references and canonical checked dates.
- Clear distinction between organisational targets and universal obligations.
- No invented current Zakaria Masjid schedule.
- Strict framework selector validation.

## Remaining checks

The Vitest suite, TypeScript build, compiled React browser acceptance and mobile visual review must run on the current commit before this feature is considered verified. GitHub runner assignment has recently failed before job execution; a runner failure is not a code test result.
