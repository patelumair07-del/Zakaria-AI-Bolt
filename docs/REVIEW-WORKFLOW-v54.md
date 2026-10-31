# Answer-review workflow — v54

Date: 26 October 2026

## What is implemented in source

- A signed-in user can explicitly submit an answer excerpt, concern category, optional note, and optional suggested correction. Copy-only reporting remains available.
- A submitter sees **My answer feedback** in their account, with their own submitted excerpt, suggested correction, latest review decision and reviewer note where one exists. Ordinary-user display is filtered by the signed-in user ID, and database row-level security remains the security boundary.
- Only an account separately provisioned in `public.answer_reviewers` with `active = true` can see the full queue and append review decisions. Membership must be granted out-of-band by a trusted administrator.
- A reviewer is not allowed to decide a proposal submitted by their own account.
- Reviewer decisions survive reviewer-account deletion, with the reviewer identity anonymised to `NULL`, preserving the decision history without retaining a dead user reference.
- The database enforces a maximum of eight proposals per authenticated account in a rolling hour. A per-user advisory transaction lock serializes inserts to prevent concurrent submissions racing past the cap.
- Submitted records and review decisions are immutable via ordinary authenticated PostgREST access. Decisions are separate append-only rows.
- “Approved” means **approved for editorial follow-up only**. It does not change the AI answer, knowledge base, prompts, mosque records, or published content.
- Attached source links must pass the shared canonical Qur’an translation / supported hadith source validator; database constraints also require complete source-kind/reference/URL pairs.
- A submitter’s proposal and linked decisions cascade when the submitter deletes their account; decisions authored by a deleted reviewer are preserved with reviewer identity set to NULL. The queue shows a shortened user UUID, not the user's email.

## Database setup

Migration: `supabase/migrations/20261026110000_add_answer_review_workflow.sql`. It has not been applied to any hosted or production project. Review and test it on a disposable Supabase/PostgreSQL project first.

Reviewer access is a privileged administrative operation. After the intended reviewer has a confirmed Supabase account, a database administrator must find that user's UUID in the trusted dashboard and provision it in the SQL editor. Replace placeholders with actual UUID values; never put credentials in the source tree.

```sql
INSERT INTO public.answer_reviewers (user_id, active, granted_by)
VALUES ('REVIEWER_AUTH_USER_UUID', true, 'ADMIN_AUTH_USER_UUID')
ON CONFLICT (user_id) DO UPDATE SET active = EXCLUDED.active;
```

Deactivate access with trusted SQL: `UPDATE public.answer_reviewers SET active = false WHERE user_id = 'REVIEWER_AUTH_USER_UUID';`

## Validation performed locally

- `node --experimental-strip-types scripts/smoke-review-proposals.mjs`: 52/52 checks pass. This includes draft validation, source URL checks, client permission contract checks, account-switch fail-closed rendering, per-user rate-limit declaration and self-review prohibition. Some checks inspect source text; they are not browser or database runtime tests.
- `node scripts/verify-offline.mjs`: 5,904/5,904 checks across 46 dependency-free suites pass.
- `node scripts/syntax-scan.mjs`: 91 TypeScript/TSX files transpile with zero syntax diagnostics; this is not a semantic type-check.
- Provider response validation: 20/20 checks pass.
- Heuristic handoff credential scan passes, with the limitation that no scanner proves absence of every secret.

## Required before actual use

Dependencies could not be installed in this environment due npm registry DNS `EAI_AGAIN`; so full Vitest, semantic typecheck and production build are blocked. PostgreSQL/Docker are absent, therefore the SQL/RLS smoke script has not been executed. Apply the migration only in a disposable database and run `scripts/test-postgres-migrations.sh`; verify cross-user proposal/history isolation, reviewer access grant/revocation, self-review rejection, rate-limit concurrency, action insert policy and account-deletion cascades. Run the full application in a browser on desktop and mobile and test session changes.

The queue is limited to the newest 50 proposals and has no pagination yet. There is no self-service reviewer application. Editorial review inside this feature does not confer mosque authority or religious expertise. A suggested correction—whether submitted or approved for editorial follow-up—must not be inserted into production content without appropriate authorised local / qualified scholarly review. No eMasjid Live recordings or other community content may be ingested without permission.
