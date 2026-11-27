# RC97 — Progress metric reconciliation

Date: 27 November 2026

## Purpose

Preserve the distinction between the older IP / VP / LPR tracker and the newer RC96 product / verification / launch-readiness scorecard. These values use different rubrics and must not be compared as if they were one continuous percentage series.

## Recovered older tracker

The historical development record in draft PR #21 (RC32–RC54) records this sequence:

| Checkpoint | IP | VP | LPR | Evidence / meaning |
|---|---:|---:|---:|---|
| RC32 | 69% | — | 10% | Milestone-weighted implementation and launch-preparation estimates |
| RC47 | 76% | 40/100 | 10% | IP reassessed using integrated-source and isolated-test evidence; VP introduced as a separate evidence-coverage index |
| RC48 | 78% | 40/100 | 10% | Added masjid tools and data-protection evidence |
| RC49 | 78% | 42/100 | 12% | Partial staging identity-configuration evidence; not live two-account acceptance |
| RC50 | 79% | 62/100 | 14% | Independent build and partial browser evidence |
| RC51 | 80% | 72/100 | 16% | Verified independent application/browser evidence; no live account or production acceptance |
| RC52–RC54 | 81% | 72/100 | 16% | No additional weighted milestone credit; RC54 had targeted workshop tests but no full-app acceptance |

The old record also explicitly says IP/LPR are internal engineering indicators, not public-facing progress claims. IP and LPR used milestone-weighted estimates; VP was a separate evidence-coverage index, not feature-test coverage or whole-app certification.

## Earlier historical baseline recovered — v128/v131

The user's recollection was substantially correct. The older progress records contain:

- **IP: 99.2%** — internal code/source implementation planning estimate. v128 records 99.2% after a prior 99.1% value; v130 temporarily displayed 97.7% after reverting to an older v112 branch estimate; v131 explicitly restored the 99.2% v128 editorial planning baseline.
- **PLR: 55.5%** — public production launch readiness, a subjective planning baseline held unchanged across v128–v131. This was not an independent audit or a measured probability of launch success.

The source uses **PLR** (Public production Launch Readiness), not LPR. The user's “55 LPR” recollection likely refers to this 55.5% PLR figure. The v131 scorecard also recorded 0/5 external verification items independently verified and explicitly stated that full React/Vite build, live AI/account flows and offline service-worker registration still lacked passing evidence.

This earlier 99.2/55.5 pair is a different historical rubric from the later RC32–RC54 IP/VP/LPR sequence (81/72/16 at RC54), and from the current RC96 product/verification/launch-readiness scorecard (62/73/28). Keep all three timelines separate.

## Newer RC96 scorecard — separate rubric

The current RC96 scorecard records:
- Product/build: 62%
- Verification progress: 73%
- Launch readiness: 28%

These are newer evidence-based planning estimates with a different category weighting. They are not a direct continuation of the older IP/VP/LPR values. In particular, 62% product/build must not be compared directly with 81% IP, and 28% launch readiness must not be presented as a direct replacement for 16% LPR.

## Reporting rules

1. Keep the older IP / VP / LPR series as historical.
2. Keep the RC96 product / verification / launch-readiness series as current.
3. Never average, add, or convert between the two rubrics without reconstructing their category weights and evidence registers.
4. Do not present either series as a measured probability of successful launch.
5. Preserve the now-recovered v128/v131 historical IP 99.2% / PLR 55.5% baseline as historical; do not present it as a current measured score.
6. Preserve the existing hard gates: migration-history reconciliation, live staging acceptance, approved community/religious sources, physical-device/privacy review, and explicit release authorization.

## Sources

- Draft PR #21, “RC32: combined native routes, recovery safeguards and authenticated AI boundary (staging)”, historical RC32–RC54 progress and verification ledger.
- Draft PR #20, “v158–v164: privacy, guided learning, Rida directory, study focus & visual QA”, records IP/LPR as unmeasured in that later, separate v158–v164 line.
- Draft PR #23, “RC89: Clarify staging AI security and readiness”, current RC96 scorecard values and release blockers.
- Historical branch `zakaria-v153-original-vision-100`: `docs/PROGRESS-v131.md`, `docs/PROGRESS-v130.md`, `docs/RELEASE-v128-EDITORIAL-BRANCH.md`.


## RC98 — migration-source recovery (27 November 2026)

A read-only comparison of the live staging migration ledger and repository history established:

- Staging has 20 recorded migration versions.
- The current application branch has four active migration files.
- Historical branch `zakaria-v158-privacy-navigation-release-qa` (commit `4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85`) contains 15 historical SQL source candidates.
- All 15 candidates were copied into `docs/migration-recovery/source-candidates/` and re-fetched from the documentation branch. All 15 Git blob hashes match the historical originals.
- Fourteen candidate names correspond to 14 entries in the live ledger. This is a name/source match only, not proof that the SQL applied to staging was byte-identical.
- Historical source-candidate coverage by matching name: 14/20 entries (70%). Exact deployed-SQL equivalence confirmed: 0/20, because no authoritative applied-SQL artifacts have yet been obtained. This is a recovery index, not a migration-completion percentage.
- Six ledger entries still have no recovered SQL source: `restrict_rls_auto_enable_function_execution`, `optimize_zakaria_rls_and_foreign_keys`, `repair_zakaria_saved_source_validation`, `zakaria_rc22_private_records_and_unapproved_drafts`, `zakaria_rc22_draft_source_allowlist`, and `zakaria_rc31_optional_encrypted_staging_vault`.
- The fifteenth historical candidate, `fix_saved_conversation_json_precedence`, has no matching entry in the current remote migration ledger and remains unclassified.

The archive is deliberately outside `supabase/migrations/` so the recovered historical files cannot be accidentally replayed by the migration runner. No staging or production database writes were performed. See `docs/migration-recovery/README.md` for the provenance, source list and safe reconciliation procedure.

The 62% product/build, 73% verification and 28% launch-readiness estimates are unchanged. Migration-source recovery is progress on a blocker, not permission to apply migrations or a reason to increase launch readiness.


### RC98 — current schema evidence

A second read-only catalog inventory confirmed that the current staging schema contains the RC22 personal-records and review-draft tables, the RC31 encrypted-vault table, the draft-source allowlist constraint, nonpublication/unauthorised draft state constraints, owner-scoped policies, and the corrected saved-conversation JSONB validation expression. All 13 public tables have RLS enabled. One `zakaria_review_drafts(user_id)` index remains absent, consistent with the earlier Performance Advisor warning. This is current-state evidence only; it does not recover the original SQL bodies or prove which migration created each object. See `docs/migration-recovery/RC98-CATALOG-INVENTORY.md`.


## RC101 — verified migration recovery and current test evidence (27 November 2026)

- The original v131 progress record was re-fetched from `zakaria-v153-original-vision-100` and confirms IP 99.2%, PLR 55.5%, offline regression 296/296, static-browser checks 29/29, local staging artifacts 7/9, and independent external verification 0/5. It explicitly says full React/Vite build, live AI/account flows and offline service-worker registration lacked passing evidence.
- Migration archive now contains 17 files. All 17 were re-fetched from the documentation branch and matched both their original Git blob SHA and recorded byte size.
- Two files recovered from PR #12 have exact remote version/name matches and explicit historical application attestation. Fourteen additional remote names have source candidates with different timestamp prefixes. Four remote entries remain without source SQL.
- A fail-closed local preflight script was added to application PR #22. It reports 0 active exact matches, 2 archived exact version/name matches, 14 name-only candidates, 4 unresolved remote entries, 1 active local-only migration, and 1 extra archived candidate. The exact archive matches remain blocked pending independently exported applied-SQL evidence.
- Final verification on the exact synced application source: 64 Vitest files / 1,877 tests passed; 107 Node tests passed; TypeScript typecheck and production build passed; build-time 10 release-transfer tests passed; bundle credential-pattern audit checked 23 files; JS budget 294,993 bytes with 14 deferred chunks.

The current RC96 scorecard remains unchanged at 62% product/build, 73% verification, 28% launch readiness. RC101 recovery and test work do not prove the remote migration SQL bodies, staging Edge Function acceptance, or launch authorization.


### RC101 Edge Function compile/lint workaround

Deno 2.9.6 was obtained in the isolated Vercel sandbox from its npm-distributed Linux binary and kept outside the repository. Both main and staging Edge Function entrypoints passed `deno check`; all four main/staging index and transport files passed `deno lint`; staging source parity/security contract passed 8/8. The first lint run exposed 12 warnings across duplicated main/staging source (empty best-effort cleanup blocks and an unused safety-notice helper). The helper was removed and cleanup comments made explicit in both implementations. The full application regression was rerun afterward: 64 Vitest files / 1,877 tests and 107 Node tests passed; typecheck/build passed; 10 build-time transfer tests passed. This is source compilation and lint evidence, not deployed Edge Function or live staging acceptance.


### RC105 — committed migration snapshot cross-check

The new `docs/migration-recovery/remote-ledger-20261127.json` contains the 20 version/name pairs from the read-only staging migration listing. A fresh read-only listing matched the committed snapshot exactly (20/20 rows, same order/version/name). Running the local preflight with the committed snapshot and archived source filenames produced the expected fail-closed BLOCKED result (2 exact archived version/name matches, 14 name-only candidates, 4 unresolved, 1 active local-only, 1 extra archive).


## RC106 — migration-history blocker resolved at source level (27 November 2026)

The original RC131 progress checkpoint is now recovered: IP **99.2%** and PLR **55.5%**. Those remain historical planning estimates, not current audited completion percentages. The RC54 tracker (IP 81%, VP 72%, LPR 16%) and RC96 scorecard use separate definitions and must not be converted or averaged.

The migration-source blocker has materially changed:
- Read-only Supabase Postgres logs recovered all 20 exact SQL bodies corresponding to the 20 remote migration versions.
- All 20 exact version/name files are now restored in active `supabase/migrations/`; all 20 active blob hashes match the log-backed recovery manifest.
- The stale 16 October filenames were removed from the active migration directory and preserved in the historical archive.
- One newer local migration, `20261126180500_bounded_rate_limit_retention.sql`, remains pending and unapplied.
- The preflight result is `RECONCILED_WITH_PENDING`, not `BLOCKED`.
- The archive contains 35 source files; all 35 match the manifest's Git blob SHA and UTF-8 byte size.
- Local preflight scenarios passed 13/13; archive-integrity tests passed 6/6.
- Deno 2.9.6 check/lint and transport tests passed; staging source parity passed 8/8.

This closes the repository-vs-remote migration source-history blocker. It does not close live staging acceptance: the pending migration is unapplied, deployed Edge Functions remain on the older staging build, staging has zero Auth users, the provider is disabled, and no two-account/browser acceptance has been performed against the live staging endpoints. Do not increase product/build or launch-readiness estimates solely because the migration source history is restored.
