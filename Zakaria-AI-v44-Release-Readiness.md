# Zakaria AI v44 — release readiness status

**Status: not ready for final review or public release.**

## Completed in v44

The response parser and saved-chat parser now use the same source metadata validator. This prevents a URL that was rejected as non-canonical at initial receipt from being silently normalised and accepted after persistence/reload. The shared validator keeps source URL rules in one place and regression tests cover this boundary.

## Checks completed in this workspace

- Dependency-free offline suite: 974/974 assertions across 41 suites passed.
- Provider source validation smoke tests: 19/19 passed.
- Saved conversation smoke tests: 10/10 passed.
- TypeScript/TSX syntax scan: 89 files, zero syntax diagnostics (not semantic type checking).
- Heuristic handoff secret scan: no disallowed `.env` files or recognised high-confidence key/token patterns detected.
- Packaged ZIP integrity check passed.

## Release blockers still requiring evidence

1. Install project dependencies in a supported Node environment and run the full Vitest suite.
2. Run `npm run typecheck` and a production `npm run build`; resolve all diagnostics.
3. Test the deployed Supabase Edge Function and configured Groq/Sunnah API access with non-production test accounts/keys.
4. Test source rendering from initial live response through save, reload, export and deletion; verify database access policies and migrations against a real disposable database.
5. Run browser end-to-end tests on mobile and desktop, plus keyboard, screen-reader, contrast, privacy, and security checks.
6. Verify community knowledge against approved official sources and obtain permission before using eMasjid Live recordings or representing mosque services as confirmed.
7. Prepare the reviewer workflow so the reviewer can propose and edit changes, and every change remains pending until explicitly approved; validate the workflow end-to-end before handing it over.

## Religious safety boundary

Zakaria AI remains an independent prototype and must not imply official Zakaria Masjid endorsement. Only Islamic/Deen-related questions and appropriately verified local information are in scope. A retrieval link establishes only that data was returned by an allowlisted source; it does not independently authenticate hadith or validate tafsir, interpretation, or personal rulings. Refer complex or personal rulings to qualified scholars.
