# Zakaria AI v62 — Dua of the Day + 25,486 verification milestone

## Added: Dua of the Day
- Added a dedicated `DailyDua` experience to the React app.
- Added nine source-linked Qur'anic duas covering guidance, forgiveness, family, knowledge, ease, provision, protection and wellbeing.
- Each entry includes Arabic, transliteration, a concise English meaning, short context, Qur'an reference and direct Quran.com source link.
- Daily rotation follows the user's local calendar day using DST-safe date arithmetic.
- Added previous / today's / next dua navigation.
- Added category filters and full-library search.
- Added browser-local favourites.
- Added a browser-local “read today” action and consecutive-day streak.
- Added copy-to-clipboard output with reference and source.
- Added a show/hide transliteration preference.
- Added responsive, focus-visible and high-contrast styling.
- Progress is intentionally framed as a gentle habit, not a religious score.

## Storage and privacy
- Dua favourites, read-day history and transliteration preference are stored only in local browser storage.
- Preference parsing fails closed on malformed JSON, unknown dua IDs and invalid date keys.
- Read-day history is bounded to the newest 400 valid day keys.

## Verification expansion
- Added `smoke-daily-dua.mjs`: 36 feature/data/UI contract assertions.
- Added `smoke-daily-dua-property-matrix.mjs`: 15,300 property assertions covering long-range rotation, local day keys, storage fuzzing, search normalisation, favourite-set semantics and streak arithmetic.
- Offline aggregate now passes exactly **25,486 / 25,486** assertions across **50 suites**.
- Syntax scan passes **94 TypeScript/TSX files** with zero syntax diagnostics.
- Provider-response validation remains **20/20**.
- Heuristic credential-pattern scan passes.

## Important limitations
- Full semantic TypeScript typecheck, Vitest and the production Vite build remain blocked because dependency entrypoints are absent in this environment.
- The new dua content is source-linked and locally checked, but still needs qualified religious/content review before public release.
- Live Supabase, browser/device, accessibility and mosque-approval gates remain outstanding.
