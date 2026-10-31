# Answer-review workflow — v53

## What is implemented in source

- A signed-in user can explicitly submit an answer excerpt, one of six concern categories, an optional reviewer note, and an optional proposed correction to a private Supabase queue.
- Submission is never automatic. Copying a report is still available; the submit button is disabled while signed out.
- Submitted source links must pass the shared canonical Qur'an-translation/hadith source validator. The database migration repeats URL allow-list and source-kind/reference consistency checks.
- Only an account that has been separately provisioned in `public.answer_reviewers` with `active = true` can see the full queue and append review decisions.
- Submissions and review decisions are immutable through normal authenticated PostgREST access. Decisions are separate append-only rows.
- “Approved” means **approved for editorial follow-up only**. It does not change the AI answer, the knowledge base, prompts, a mosque record, or published content.
- A submitter’s own proposal and its decisions cascade when the submitter deletes their account; decisions authored by a reviewer are retained with reviewer identity set to NULL if that reviewer account is deleted. The review queue displays a truncated account UUID, not an email address.

## Database setup

The migration `supabase/migrations/20261026110000_add_answer_review_workflow.sql` must be reviewed and applied to a disposable/non-production Supabase project first. No hosted project was changed during this development step.

Reviewer access is a privileged administrative operation. After the intended reviewer has a confirmed Supabase account, a database administrator must find that user's UUID in the trusted Supabase dashboard and provision it using the SQL editor. Example (replace both placeholders with actual UUID values; never put credentials in the source tree):

```sql
INSERT INTO public.answer_reviewers (user_id, active, granted_by)
VALUES ('REVIEWER_AUTH_USER_UUID', true, 'ADMIN_AUTH_USER_UUID')
ON CONFLICT (user_id) DO UPDATE SET active = EXCLUDED.active;
```

Deactivate access using the trusted SQL editor:

```sql
UPDATE public.answer_reviewers SET active = false
WHERE user_id = 'REVIEWER_AUTH_USER_UUID';
```

Do not allow users to choose or self-assign reviewer membership. The migration grants authenticated clients read access to their own membership row only; membership writes are reserved to a trusted database administrator/service role.

## Validation

Run these commands after dependencies are available:

```bash
node --experimental-strip-types scripts/smoke-review-proposals.mjs
npm run verify:offline
npm run typecheck
npm test -- --reporter=dot
npm run build
ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1 PGHOST=localhost PGDATABASE=zakaria_test bash scripts/test-postgres-migrations.sh
```

The dependency-free review smoke test exercises runtime draft validation and checks the UI/RLS contract in source. The PostgreSQL smoke script now includes reviewer isolation, submission, append-only decision, and null-source rejection cases. They still must pass against a real disposable PostgreSQL/Supabase-compatible database before this workflow can be marked database-verified.

## Known limitations

- The current queue is capped to the newest 50 proposals and does not yet paginate.
- Reviewer access must be provisioned out-of-band; no self-service reviewer application or approval process exists.
- The queue stores the submitted answer excerpt and notes; users are told to remove personal/sensitive details before submission. It does not store the original user question.
- Decisions are audit events only. There is no merge, publish, or direct knowledge-base-edit feature by design.
- Database migration, Supabase RLS execution, live auth, session expiry, browser accessibility, and account deletion effects must be verified in a non-production environment.
- This review workflow is not mosque approval. Zakaria Masjid facts and religious guidance still need the relevant authorised or qualified human review.
