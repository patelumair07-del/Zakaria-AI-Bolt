# Islamic lesson editorial governance — 3 December 2026

## Status

**Workflow implementation: added to the recovery branch. No religious lesson has been approved by this work.**

The Qur'an, Hadith, General Islamic Knowledge and Worship knowledge modules remain empty. This implementation creates a stricter content contract and retrieval gate; it does not author lessons, verify sources, authenticate reviewer qualifications, or create an administrative interface.

## What is now enforced in the application domain

For the four lesson categories above, knowledge retrieval now requires an explicit editorial record with:

- A lesson identifier and positive version number, bound to the exact lesson ID and exact reviewed text snapshot.
- Source title, author/editor, publisher, edition, publication year, locator, identifier and exact source reference, bound to the document's own source title and reference.
- Original language and a declared representation: direct quotation, translation, paraphrase or summary.
- Translator identity whenever the content is classified as a translation.
- A reviewer identity, name, stated qualification, institution/authority, review timestamp, rationale and evidence reference.
- An explicit approve decision.
- An editorial history whose latest event approves the same current version.

Missing or incomplete editorial evidence fails closed in both the client knowledge retrieval layer and the Supabase Edge Function's shared server-side source selector. Both gates bind the approval to the lesson ID, exact source title/reference and exact reviewed text snapshot, and reject author self-approval. A content edit without a fresh review cannot inherit the old approval. The server-side gate independently checks that the latest approval event matches the reviewer identity, version and exact ISO timestamp. Existing non-Islamic directory records are not forced into the religious review schema. The Tabligh pathway remains under its existing source/provenance handling and is not reclassified as one of the four currently empty lesson modules.

## Workflow states

- draft → pending-review
- pending-review → changes-requested, approved, rejected or archived
- changes-requested → pending-review or archived
- rejected → draft or archived
- approved → archived
- archived → no further transition

An edit creates a new version, clears the previous reviewer approval and returns the lesson to draft. Approval cannot be carried forward to changed wording.

## Important limits

- The code records a reviewer's stated qualification; it does not authenticate that qualification or determine whether the person is genuinely qualified.
- A source URL or bibliographic reference is not proof of correct quotation, translation, context, grading or interpretation.
- The synthetic names and source records in tests are test fixtures only. They are not real scholars, institutions, sources or approvals.
- This is not a secured authoring/reviewer UI. Do not expose a public editor or use client-side identity as reviewer authentication. UI integration remains blocked until a protected role and server-side authorization workflow is designed and tested.
- No new migration, database write, public deployment, external contact or spending was performed.

## Verification to run

The new Vitest suite is src/zakaria-ai/knowledge/__tests__/editorial-review.test.ts. It covers required fields, translator metadata, reviewer identity/qualification, date, approval state, history, legal transitions, version invalidation and client retrieval eligibility. The server-side regression suite is scripts/smoke-reviewed-knowledge-selection.mjs; it verifies the shared Supabase selector fails closed for all four lesson categories without explicit approval and preserves existing community/Tabligh selection.

The existing knowledge retrieval suite also needs to pass because the new gate is intentionally fail-closed for the four religious lesson categories. Full CI is the acceptance authority for the branch head; a commit alone is not a test result.

## Next steps before launch

1. Decide and document the actual authorised reviewer roles and qualification policy with the relevant religious authority.
2. Build a protected reviewer/editor interface with server-side role checks, immutable decision history and separation of author and reviewer.
3. Populate lessons only from traceable editions and exact source locations.
4. Obtain real qualified review, record evidence, then run content-specific QA.
5. Verify the same approval gate in every server-side retrieval/AI path, not only the browser-side knowledge retrieval module.
