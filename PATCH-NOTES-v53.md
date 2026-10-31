# Zakaria AI v53 — persistent answer-review workflow

Date: 26 October 2026

## Implemented
- Added `src/features/review-proposals-api.ts` for bounded report validation, canonical source re-validation, authenticated proposal submission, reviewer membership lookup, capped queue retrieval, and append-only reviewer decisions.
- Added `src/components/ReviewerQueue.tsx` for an authenticated, membership-gated review queue with proposal details, optional reviewer notes, and accept/reject/request-changes decisions.
- Wired account-session state to chat report submission; users explicitly submit to the private queue, while copy-only reporting remains available without an account.
- Added migration `20261026110000_add_answer_review_workflow.sql` with RLS for submitter-only proposal access, out-of-band reviewer membership, reviewer-gated queue access, and append-only decision events.
- Source URLs must match the canonical Qur'an translation or supported hadith URL allow-lists. Database checks require complete matching source kind/reference/URL metadata.
- Expanded the PostgreSQL migration smoke script with reviewer isolation and workflow checks.
- Added 45 targeted validation and RLS-contract checks in `scripts/smoke-review-proposals.mjs` and included the suite in `verify-offline.mjs`.
- Fixed a duplicate email field in the sign-up/sign-in form found while wiring the session callback.

## Security posture
- A signed-in user cannot self-promote to reviewer.
- Authenticated clients cannot update/delete proposal and decision records through PostgREST; the server stores decisions separately.
- An editorial approval is explicitly not a publication or live-answer update.
- Proposed corrections are not considered religiously valid because someone submitted or approved the proposal.

## Verification notes
- The dedicated 45-check review workflow smoke suite passed locally.
- Full offline suite, syntax scan, credential-pattern scan, and archive integrity need to be rerun for the final v53 bundle.
- `npm ci` could not complete in this runtime because npm registry requests returned DNS `EAI_AGAIN` and npm exited with an internal error. Full Vitest, semantic TypeScript check, and production build remain blocked.
- PostgreSQL/Docker are not available in this runtime; the expanded migration test is committed for CI but has not run here.
- No deployed Supabase project or live service was modified or verified.
