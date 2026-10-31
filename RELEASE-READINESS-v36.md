# Zakaria AI v36 — release readiness record

**Decision: BLOCKED for public deployment or community pilot.** This is a source-review prototype only.

## Verified from the v35 work record

- Dependency-free verification: 908/908 assertions across 39 suites passed.
- TypeScript/TSX syntax-transpile scan: 87 files scanned, zero syntax diagnostics. This is not semantic typechecking.
- Heuristic secret scan: no disallowed `.env` files or recognized high-confidence key/token patterns detected; heuristic coverage is limited.
- ZIP integrity check passed for the v35 source archive.

## Not verified / still required

- `npm ci` timed out; dependencies were not installed. Therefore semantic typecheck, full Vitest suite, and production build are not confirmed.
- PostgreSQL migrations and RLS tests against a disposable database.
- Non-production Supabase tests for signup/sign-in, saved conversations, account deletion, rate limiting, and proxy trust.
- Real browser and mobile checks, keyboard-only use, screen-reader announcements, and responsive layout.
- Qualified-scholar review of Islamic answer quality and citations.
- Safeguarding review, privacy/data-protection review, and written approval from an authorised mosque representative before any official positioning.

## Required release evidence

Record the date, environment, command, exit code, and attached log for each technical gate. Record the reviewer, scope, date, findings, and explicit approval/block decision for each human review. A source-level smoke test does not replace a rendered interaction test; a standalone HTML preview does not prove the React app or backend works.

## Scope and trust boundaries

- Answer Islam/Deen-related questions only; redirect unrelated worldly questions.
- Keep verified local mosque information separate from general Islamic information; do not invent local details, prayer times, announcements, Qur'an verses, hadith, or citations.
- Do not claim to be an Imam, Mufti, scholar, or human; escalate personal rulings to qualified scholars.
- Do not imply Zakaria Masjid endorsement without explicit written permission.
- Urdu is not implemented in the React app; the standalone preview's Urdu control is preview-only.

## v36 work in this package

The v36 addition is a more explicit independent-review protocol and release-readiness record. It does not claim new application functionality or turn any blocked technical gate green.
