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

The user recalls a still older figure of approximately 99% IP and 55% LPR. Those exact figures and their checkpoint/rubric have not yet been located in the accessible repository history. Do not overwrite the recovered 81/72/16 checkpoint or assert that 99/55 is disproven; keep it marked as an unverified historical recollection pending recovery of the source tracker.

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
5. Reconcile the remembered ~99% IP / ~55% LPR only after locating its original scorecard, formulas, or dated checkpoint.
6. Preserve the existing hard gates: migration-history reconciliation, live staging acceptance, approved community/religious sources, physical-device/privacy review, and explicit release authorization.

## Sources

- Draft PR #21, “RC32: combined native routes, recovery safeguards and authenticated AI boundary (staging)”, historical RC32–RC54 progress and verification ledger.
- Draft PR #20, “v158–v164: privacy, guided learning, Rida directory, study focus & visual QA”, records IP/LPR as unmeasured in that later, separate v158–v164 line.
- Draft PR #23, “RC89: Clarify staging AI security and readiness”, current RC96 scorecard values and release blockers.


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
