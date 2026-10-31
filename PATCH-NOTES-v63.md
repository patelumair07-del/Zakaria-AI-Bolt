# Zakaria AI v63 — 36-day Dua rotation + 100,000 verification milestone

## Dua library expansion
- Expanded the source-linked Qur'anic dua collection from **9 entries to 36**.
- The deterministic daily sequence now has more than a month of unique entries before repeating.
- Added source-linked duas covering accepted deeds, submission, patience, righteous offspring, forgiveness, steadfastness, oppression, prayer, parents, mercy, adversity, settlement, wisdom, gratitude, rescue, believer-to-believer mercy and completed light.
- Retained Arabic, transliteration, concise meaning, context, Qur'an reference and Quran.com source for every entry.
- Changed UI wording from “verified” to the more accurate **“source-linked”**, because qualified religious review is still outstanding.
- The UI now displays the library size dynamically from `DAILY_DUAS.length`.

## 100,000 assertion challenge
- Expanded `smoke-daily-dua-property-matrix.mjs` from 15,300 to **89,814** property assertions.
- Aggregate offline verification now passes exactly **100,000 / 100,000** assertions across **50 suites**.
- The extra cases test real input variation rather than no-op counters: long-range date rotation, local-day/DST boundaries, hostile local-storage payloads, search normalization, favourites, circular navigation, source/reference binding, category isolation, completion idempotence and streak arithmetic.
- Updated `verify-offline.mjs` expected totals so unexpected counts fail the aggregate verification.

## Other checks
- Daily-dua feature/data/UI contract checks: **36/36**.
- TypeScript/TSX syntax scan: **94 files** with zero syntax diagnostics.
- Provider-response validation: **20/20**.
- Heuristic credential-pattern scan: pass.

## Important limitations
- 100,000 offline assertions do not equal production approval.
- Full semantic TypeScript typechecking, Vitest and the Vite production build remain blocked by missing local dependency entrypoints.
- Live Supabase/RLS, browser/device/accessibility, privacy/security and mosque approval gates remain outstanding.
- The expanded Qur'anic dua collection still needs qualified human Islamic review before public release.
