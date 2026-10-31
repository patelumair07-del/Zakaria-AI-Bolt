# Zakaria AI v40 — Release Readiness

**Status: NOT READY FOR PUBLIC RELEASE.** v40 hardens the local knowledge retrieval boundary; it does not clear outstanding live integration or human review gates.

## Completed in this version
- Runtime-safe category handling in the retrieval function.
- Retrieval output cap (maximum 10), invalid-limit fallback, question-length cap, deterministic tie ordering.
- Offline suite: 965/965 assertions across 41 suites.
- TypeScript/TSX syntax scan: 88 files, zero syntax diagnostics.
- Heuristic handoff secret scan: no disallowed `.env` files or recognised high-confidence key/token patterns.

## Must happen before release
1. Install dependencies in a trusted environment and run the full semantic typecheck, Vitest suite, and production build.
2. Run browser-based testing on desktop and mobile, including keyboard navigation and screen readers.
3. Test real Supabase authentication, persistence, deletion, rate limiting, database migrations, provider errors, and citations against a controlled environment.
4. Independently verify every religious source, translation, hadith grading, and any curated Da'wah & Tabligh material with qualified reviewers.
5. Complete privacy/data-protection and safeguarding reviews, especially before collecting age, gender, or other profile data.
6. Obtain written permission before presenting any local content, recordings, logo, or integrations as officially associated with Zakaria Masjid or Rida institutions.

## Important distinction
The offline checks validate code-level invariants and mock/source patterns only. They do not prove the live website works, that all religious material is correct, or that the service is approved by the mosque.
