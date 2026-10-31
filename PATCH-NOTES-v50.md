# Zakaria AI v50 — clearer religious-source presentation

## Changes
- The chat source panel now labels a retrieved Qur'an translation separately from a retrieved hadith record.
- Link text and accessible labels identify which type of retrieved material is being opened and include its reference.
- Wording explicitly avoids implying that a retrieved Qur'an translation is tafsir or a ruling, or that a retrieved hadith record has been independently authenticated.
- Updated the Qur'an provenance smoke check to assert the new, more specific translation link wording.
- Kept the configured offline test total unchanged at 4,500 across 44 suites.

## Verification
- Dependency-free offline verification: 4,500/4,500 across 44 suites.
- Provider response validation smoke test: 20/20.
- Syntax scan: 89 TS/TSX files, zero syntax diagnostics (not a semantic typecheck).
- Heuristic secret scan passed; this is not a guarantee that all sensitive data is absent.

## Release status
Not ready for final review or public deployment. Full Vitest/typecheck/build, live provider and deployed Supabase checks, real database/RLS/auth lifecycle tests, browser/mobile and manual privacy/accessibility/security checks, content permissions, and the editable reviewer workflow remain outstanding.
