# Zakaria AI v53 — release readiness

**Status: NOT READY for final external review, real personal data, pilot, or public deployment.**

## Newly implemented
- Authenticated answer-review proposal submission with explicit user action and source metadata re-validation.
- A reviewer queue gated by a trusted membership table, with append-only decisions and no automatic publishing or live-answer modification.
- New Supabase migration for proposals, reviewer membership, and decision records with row-level security and least-privilege client grants.
- 45 targeted runtime input-validation and source-level UI/RLS-contract checks.
- PostgreSQL migration test script now covers proposal isolation, active reviewer queue access, decision insertion, and rejection of a source record missing its URL.
- Corrected duplicate email input in the account form.

## Evidence and limitations
- Dedicated review-workflow smoke suite: 45/45 passed.
- Full `npm ci`: BLOCKED by npm registry DNS errors (`EAI_AGAIN`), followed by npm's `Exit handler never called!` error.
- Full Vitest, semantic TypeScript type-check, and production build: NOT RUN because dependencies are unavailable.
- PostgreSQL migration/RLS integration tests: NOT RUN in this runtime; the local environment lacks PostgreSQL/Docker. CI test code is present but has not run during this turn.
- Live provider/Supabase integration, browser/mobile and accessibility review, approved mosque content, scholarly review, safeguarding/privacy review, and deployment are still unverified.
- Reviewer membership is not provisioned by default. A trusted administrator must manually enable a confirmed account in `public.answer_reviewers` after the migration is safely applied.
- Review decisions never publish content or change the live assistant; human editorial workflow outside the app remains necessary.

## Release gates still required
1. Retry locked dependency installation from a network-enabled machine and pass Vitest, semantic type-check, and production build.
2. Run all migrations and the expanded SQL/RLS smoke test on a disposable Supabase-compatible project; confirm cross-user isolation with separate dummy accounts.
3. Verify reviewer membership provisioning, revocation, proposal submission and account-deletion cascades end to end.
4. Test mobile/desktop behaviour, keyboard/screen-reader access, timeout/error states, privacy disclosures and session expiry.
5. Verify live AI provider and official data sources; ensure all unrelated worldly questions are refused in the deployed path.
6. Obtain qualified review of religious content, safeguarding and privacy/security sign-off, permission for any community recordings/content, and written permission before representing the tool as a Zakaria Masjid service.

Passing offline checks does not authenticate hadith, validate a religious interpretation, confirm current mosque facts, or certify release readiness.
