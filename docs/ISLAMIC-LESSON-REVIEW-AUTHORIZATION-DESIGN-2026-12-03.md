# Islamic lesson review authorization design — 3 December 2026

## Status

**Design and domain contract only. Not a database migration, not deployed, and not a live reviewer service.**

The current `answer_reviewers`, `answer_review_proposals`, `answer_review_actions` and `answer_review_edit_drafts` tables are exclusively for reviewing user-reported AI answers. Their decisions mean editorial follow-up, not approval of Islamic lesson content. They must not be reused as Islamic editorial authority.

The repository migration confirms the mismatch at schema level: `answer_reviewers` contains only `user_id`, `active`, `granted_at` and `granted_by`. It has no qualification, institution/authority, credential evidence, revocation metadata or lesson-specific scope. Its decision enum is `approved_for_editorial_follow_up`, `rejected` and `changes_requested`; none of these means that a Qur'an, Hadith, worship or general Islamic lesson has been religiously approved. The answer-review UI explicitly tells users that decisions do not publish or change assistant answers.

The connected production project has those answer-review tables. The separate development project currently has only `rate_limit_windows` and a migration history that does not match the repository. No schema writes were made to either project.

## Domain authorisation contract

New code in `src/zakaria-ai/knowledge/editorial-review-authorization.ts` defines:

- `EditorialReviewerMembership`: a trusted provisioned membership record with user ID, display name, qualification, institution/authority, credential evidence reference, grant timestamp, granting administrator, active state and revocation timestamp.
- `authoriseEditorialReviewer`: checks the authenticated actor against the trusted membership record, requires an exact boolean active state and null revocation timestamp, rejects malformed/inactive/revoked membership and self-granted membership, requires complete qualification evidence, binds the decision's identity/qualification/authority to the provisioned record, requires a separate review-specific evidence reference, and ensures the review happened after membership was granted. Credential-verification evidence and lesson-decision evidence are distinct records.
- `transitionWithAuthorisedReviewer`: permits a review transition only after the above checks pass.

**Critical integration boundary:** the membership argument must be loaded server-side from a protected database table after authenticating the request. A membership object supplied by the browser is not trusted and cannot grant authority. The pure domain helper is not itself an authentication or database security boundary.

The membership record represents an authorised human provisioning decision. Software can check that the record exists and is internally consistent; it cannot establish that a scholar's credentials are genuine or that a review is religiously correct.

## Proposed dedicated database model

The following is a design target for a later CLI-generated migration. It is not executable migration SQL and has not been applied.

### `islamic_lesson_reviewers`

One row per provisioned reviewer:

- `user_id` primary key, FK to `auth.users(id)`
- `display_name`, `qualification`, `institution_or_authority`
- `credential_evidence_reference` (restricted evidence locator; no credential documents stored in public tables)
- `granted_at`, `granted_by` (must be a different administrator)
- `active`, `revoked_at`, `revoked_by`, `revocation_reason`

Provisioning and revocation are administrator-only operations. Ordinary authenticated users may at most read their own membership status. No self-enrolment, no client insert/update/delete, no user_metadata/JWT user-editable claims as authority. A revocation must take effect at the database policy boundary, not wait for a stale client claim to refresh.

### `islamic_lesson_submissions`

Versioned lesson submissions:

- `id`, `lesson_key`, `version`, `author_id`
- `category` constrained to `islamic`, `quran`, `hadith`, `worship`
- `title`, `content`, `content_sha256`
- complete source metadata (title, author/editor, publisher, edition, year, locator, identifier, exact reference, original language, representation, translator when relevant)
- `status` constrained to draft, pending_review, changes_requested, approved, rejected, archived
- server-created timestamps

Submissions are immutable after entering review. An edit creates a new version and requires fresh review. The content hash is calculated server-side from a canonical representation; a browser-supplied hash is never accepted as proof.

### `islamic_lesson_review_events`

Append-only review decisions:

- `id`, `submission_id`, `reviewer_id`
- decision: approve, request_changes, reject
- reviewer qualification/authority snapshot and evidence reference
- rationale, evidence reference, server-created timestamp
- exact reviewed content hash and version

A database trigger must stamp event time. The reviewer ID must equal `auth.uid()`; the reviewer must have active dedicated membership; the author must not be the reviewer; the event hash/version must match the immutable submitted version. UPDATE and DELETE are denied to API roles. A later decision is a new event, never an overwrite.

## Access matrix

| Actor | Reviewer membership | Lesson submissions | Review events |
|---|---|---|---|
| anon | no access | no access | no access |
| authenticated author | own membership status only | create/read own drafts and submissions | read own submission history only |
| active editorial reviewer | own membership status | read eligible review queue and submitted versions | append decisions for other authors; read events allowed by queue policy |
| revoked reviewer | own inactive status | no reviewer queue access | no new decisions |
| trusted administrator | provision/revoke out-of-band | administrative access only through controlled process | audit access; no silent history edits |
| service role | server-only | server-only | server-only |

Every exposed table requires RLS and explicit grants. Policies use `TO authenticated` plus ownership or active membership predicates; `TO authenticated` alone is not authorisation. No public security-definer function is introduced. If a view is required, it must use `security_invoker = true` on PostgreSQL 15+ or remain in a private schema.

## Required database tests before integration

- Anonymous access denied.
- Authenticated non-reviewer cannot read other authors' submissions or reviewer events.
- User cannot insert, update or delete reviewer membership.
- Reviewer can read the queue only while active.
- Reviewer cannot review their own submission.
- Reviewer ID cannot be spoofed.
- Decision timestamp is generated by the database.
- Decision content hash and version must match the immutable submission.
- UPDATE/DELETE of review events is denied, including by their author.
- Revocation blocks the next query/insert immediately.
- No role or qualification can be self-assigned through user metadata.
- All four religious categories remain ineligible for retrieval until an approved event is present and bound to the exact content hash.

## Next implementation sequence

1. Reconcile the development project's migration history with the repository without changing production.
2. Use the supported Supabase CLI workflow to create the migration file; do not hand-invent its filename.
3. Apply only to an explicitly identified development database after verifying project identity and migration baseline.
4. Test RLS using distinct synthetic author, reviewer, revoked reviewer and ordinary-user identities.
5. Run Supabase security issues/advisors and inspect every policy and grant.
6. Implement the Edge Function that authenticates the caller, fetches reviewer membership server-side and invokes the domain contract.
7. Add the reviewer UI only after the database and Edge Function checks pass.
8. Keep all four Islamic lesson libraries empty until actual sources and qualified human review are recorded.

## Supabase compatibility notes

The design follows the current Supabase RLS guidance: RLS on every exposed table, explicit grants, `TO authenticated` policies with ownership/authorisation predicates, no user-editable metadata for privilege decisions, and no default RLS-bypassing views. The 2026-10-30 Data API exposure default change also means table exposure and SQL grants must be reviewed explicitly rather than assumed.
