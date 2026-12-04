# Zakaria AI — local terminal verification evidence

**Run:** 30 November 2026, approximately 15:38 UTC  
**Device:** Chromebook Linux container `penguin` (Desktop Commander online)  
**Node:** v24.22.3 · **npm:** 11.19.1 · **Python:** 3.13.5

## What was actually available

The local `/home/patelumzino/zakaria-workbench` directory is a verification workspace, not a full application checkout. Its `repo-metadata` directory is a curated, fingerprint-verified subset from an earlier release candidate. The `rc114-candidate` directory is a curated snapshot of PR #31 head `bcf2bb102f036a99f252a8c74c27d0974e73c19c`, not the canonical full-product candidate.

The canonical full-product candidate remains PR #20, branch `zakaria-v158-privacy-navigation-release-qa`, exact commit `4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85`. That full checkout was not present locally.

The workbench has no Git or Chromium executable. Available memory fluctuated around 576–609 MB. No package installation or full build was attempted. A public codeload archive request returned HTTP 404; no archive was downloaded.

## Passed local test suites

| Scope | Result |
|---|---:|
| RC102 archive integrity and production bundle | 8/8 |
| Synthetic auth, cloud-vault and timetable isolation | 8/8 |
| RC114 source fingerprint, route, knowledge pipeline, learner progress and corpus | 38/38 |
| RC116 chat stop/cancellation source and behaviour | 17/17 |
| UI source review | 2/2 |
| RC97 fail-closed release-gate behaviour | 13/13 |
| Captured public concept-preview checks | 10/10 |
| v202 static candidate checks | 8/8 |
| **Total** | **104/104** |

Additional non-counted checks included 23/23 GitHub blob fingerprints for the older chat-security snapshot, RC116 exact-source fingerprint verification, and a successful import check confirming 24 route IDs.

## Workbench maintenance

Two stale temporary-path assumptions were corrected locally:

1. `bin/verify-lightweight-suite.sh` now skips absent temporary RC95/RC96 fixtures explicitly, rather than aborting before the retained local RC102/bundle tests. A skip is not counted as a pass.
2. `live-site-baseline-20261128/live-baseline.test.mjs` now reads its adjacent captured `index.html` and `inline.js` files rather than relying on missing `/tmp` copies.

The retained combined local verification then passed. Direct RC114 and RC116 test suites passed independently. The larger `verify-rc114-local.sh` wrapper did not complete as a whole because its initial legacy RC95/RC96 dependency was absent; do not describe that wrapper as a full pass.

## What this does not prove

- No full React/Vite application build or semantic TypeScript check.
- No full upstream Vitest suite.
- No Chromium, visual, mobile or accessibility acceptance.
- No live Supabase Auth/RLS or two-account isolation test.
- No live AI provider test or provider activation.
- No live Netlify/production verification or deployment.

## Next engineering step

Obtain a complete authenticated local checkout of the exact PR #20 candidate without changing the existing workbench. Then run its locked dependency and test workflow only if memory permits and all usage remains within free allowances. Until then, continue source review against the exact GitHub candidate and keep the older RC31/RC114 snapshots clearly labelled as historical evidence.

No merge, deployment, production, database, billing, provider or hosting settings were changed during this session.
