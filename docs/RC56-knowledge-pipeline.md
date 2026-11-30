# RC56 — knowledge preparation and ranked retrieval

Private editorial intake for eight knowledge categories and four languages. Each record requires candidate wording, source edition, precise reference and reviewer question. Optional institutional page IDs are constrained to the existing RC52 directory. Up to 20 drafts; edit, remove, strict versioned import and manual copy. Packet rejects approval and provenance metadata and remains explicitly pending-review. No persistence, publication, authority, authentication, network or connection from these drafts to the approved corpus.

Existing approved-only retrieval now ranks by whole tokens, term coverage, title and source matches, stable ID order, Arabic diacritic normalisation, duplicate-ID quarantine, category alignment and bounded result count. This is not semantic retrieval or a live model; ranking does not establish correctness. Actual eight knowledge modules still have no approved entries. Synthetic fixtures are not shipped as knowledge.

823 isolated precommit JavaScript assertions executed against core functions with repository source directory and synthetic fixtures. Vitest integration tests written but not run. RC55 Actions failed with jobs showing no steps; log retrieval returned 404 BlobNotFound, so no root cause asserted. Full RC54–56 build and browser acceptance pending. RC53 remains fully accepted rollback. No score increase (81/72/16), dependency, database, live model or deployment change.

Second review: corrected Unicode search to preserve combining marks (Bengali and other scripts), reject rather than silently truncate overlong term sets, expanded packet transport cap to allow every valid escaped 20-row packet, and hardened malformed approved record guards. Added distinct read-only approved library UI (no candidate drafts can enter it). 56 follow-up core assertions passed, including a 132374-character escape-expanded maximum packet, multilingual tokens, term limits and verification of all eight actual empty modules. Added browser suite across six configurations and integrated it into independent acceptance; not executed. No change to release scores.

Third review: global duplicate-ID quarantine now applies before category filtering, and invalid runtime category values fail closed. Executed 214 assertions against the retrieval wrapper after removing TypeScript-only annotations/imports, injecting synthetic modules and the fetched ranker. This covered all eight category gates, all 64 category pairs, wrong-module records, invalid runtime categories and malformed approval fields. Added real Vitest module integration tests; full Vitest/browser run remains pending. No approved records introduced.


## Tabligh editorial taxonomy extension (RC117 follow-on)

Pending Tabligh drafts now require one explicit topic label: qualities, taleem, mashwarah, gasht, khurooj or sharing. These are filing labels only; they do not assert religious status, local practice, schedules, rulings or authority. A separate general label exists only to preserve older version-1 Tabligh drafts during import.

New exports use packet version 2. Imports continue to accept version 1 and migrate old Tabligh drafts to general so existing private packets are not lost. The pending-only boundary remains unchanged: no approval, publication, persistence, or retrieval path was added. Draft duplicate detection now includes the topic label.

Independent Node 22.16.0 checks executed against the exact updated knowledgePipeline.mjs Git blob (SHA-1 d4b009ddd803c6102726d94ce84a940be66d5091): 14/14 passed. Coverage includes all six topic labels, invalid/cross-category topic rejection, version-2 roundtrip, version-1 migration, pending-only metadata rejection, topic-aware duplicate detection, packet bounds, and approved-retrieval regression checks. Vitest, TypeScript typecheck, React build and browser UI acceptance remain pending.
