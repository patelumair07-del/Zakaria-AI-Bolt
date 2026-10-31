# Zakaria AI v48 — release readiness

**Status: NOT READY for final community review.**

## Verified in this workspace
- 4,500/4,500 dependency-free assertions across 44 suites.
- 20/20 provider response smoke assertions.
- 89 TS/TSX files passed the syntax transpilation scan with zero syntax diagnostics.
- Configured heuristic secret scan found no disallowed `.env` files or recognised high-confidence credential patterns.
- ZIP integrity check passed.

## Still required before release/review
1. Install dependencies and run the complete Vitest suite.
2. Run semantic TypeScript typecheck and production build.
3. Test live provider calls and deployed Supabase Edge Function behaviour.
4. Review database migrations, RLS policies, authentication, recovery, deletion, and saved-chat persistence against a real test environment.
5. Conduct manual mobile/desktop, accessibility, privacy, abuse/safeguarding, and failure-mode tests.
6. Verify official mosque facts against approved sources and obtain permission for any community recordings/content.
7. Complete an editable review workflow in which a reviewer can propose edits, edit the proposed change, accept/reject it, and preserve version history without auto-merging.

Passing metadata validation means only that a source record conforms to local rules. It does not independently authenticate a hadith or validate a religious ruling. Zakaria AI must remain Deen-only, must not fabricate mosque details or religious sources, must not present itself as an Imam/Mufti/scholar, and must refer personal rulings to qualified scholars. No official endorsement should be claimed without explicit approval.
