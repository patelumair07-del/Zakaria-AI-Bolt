# v82 change summary

- New `SourceReviewDesk` UI + `source-review` engine: private reference review, numeric Qur'an bounds, unverified copy format.
- New `SurahPractice` UI + `surah-practice` engine: 10 offline source-metadata recall cards; no scores/tracking.
- Timetable Edge function stamps a shared fetched snapshot at its first actual upstream request, instead of restamping each cache hit.
- Public five-daily-prayer feed validator refuses fabricated or absent separate Jumu'ah fields; handles invalid clock values without throwing.
- Friday next congregation calculation excludes the unconfirmed daily-table Zuhr proxy, while weekday Zuhr remains available.
- Dashboard rechecks validated source metadata for expired verification on every visible clock update.
- Added regression scripts for provenance, Friday safety, privacy/source review and all 114 surah metadata variants. Added a Chromium compiled-engine test fixture separate from real React UI tests.
- Updated offline suite registration, docs and package handoff. No claim of deployment or official mosque endorsement.
