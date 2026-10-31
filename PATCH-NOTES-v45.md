# Zakaria AI v45 — complete Quran retrieval provenance

## Change
The shared chat-source validator now requires every Qur'an translation citation to include all expected retrieval metadata: `sourceKind: quran-translation`, `language: English`, `retrievalProvider: alquran.cloud`, and `verificationScope: retrieval-only`, alongside a canonical allowlisted URL and a non-empty bounded translation label.

Previously, the source URL and translation label could be accepted while one or more provenance markers were missing or contradictory. Such incomplete metadata is now rejected as a citation. The answer text remains available when optional citation metadata fails validation.

## Tests
- Added Vitest table-driven regression cases for missing or contradictory Qur'an provenance.
- Added a dependency-free provider-response smoke assertion covering those cases.
- Updated the offline verification harness expected count.

## Boundaries
A retrieval-only citation establishes that source metadata passed local validation; it does not independently authenticate a hadith, prove a religious interpretation, or guarantee the remote source remains available. Full Vitest, typecheck, production build, browser, deployed Supabase and live provider tests remain separate release gates.
