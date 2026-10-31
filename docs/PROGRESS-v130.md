# Zakaria AI v130 — progress and truthfulness scorecard

Date: 30 October 2026. Starting codebase: **v129 canonical merged source**. All older v128 branches remain archived as historical sources only.

## Bars and evidence

| Track | Value to display | Meaning |
|---|---:|---|
| Code/source implementation (planning estimate) | 97.7% | Subjective internal planning estimate, +0.1 percentage points compared with last documented v112 estimate (97.6%). Not a coverage metric or third-party certification. |
| Public launch readiness (planning estimate) | 55.5% | **Unchanged**; no new live build, database/auth, provider, deployment or independent approval evidence. This must not be sold as production-ready. |
| Offline regression | 295/295 (100%) | 295 dependency-free suites passed on the source tree; includes millions of repeated numeric/property tests, not 105 million independent users or factual Islamic answers. |
| Browser UI (static preview) | 29/29 (100%) | Real Chromium interaction test of static HTML; does not prove a React/Vite build, a functional live AI provider, or installed Android PWA. |
| Local staging inventory | 7/9 (77.8%) | Seven source/config/static artifact checks detect files. Locked dependencies and compiled React bundle are missing; artifact presence alone does not prove correctness. |
| Deployment input | 0/1 | No canonical HTTPS staging origin is configured in this runtime. |
| Live launch evidence | 0/5 verified | Real DB, Auth, AI-provider, independent religious/safeguarding review and retention approval are **not** verified. It is not a total app readiness percentage. |

## v130 code changes

- New `scripts/check-v130-staging-readiness.mjs` is a **read-only** readiness inventory; it reports only hardcoded check IDs and booleans, never origin names, JWTs, credentials, or user content. It writes `artifacts/v130-readiness.json`. `--report-only` exits zero only for inventory collection; the default release gate **fails closed (exit 2)** even when source artifacts exist, because a real deployment/approval cannot be inferred locally.
- New `scripts/run-v130-real-pwa-gate.mjs` runs the existing **real** Chromium SW+CacheStorage offline test with a 25-second hard deadline, bounded output and process-group cleanup. Chrome startup errors, offline navigation errors, incomplete test output and timeouts remain **blocking**, never reported as success.
- New `scripts/smoke-v130-launch-truth.mjs` adds 50 dependency-free checks for the readiness inventory, no-credential output, stage URL safety, release truthfulness, and PWA wrapper, and is enforced in both the offline runner and CI.
- Updated the existing 100-point release audit to verify the new real PWA wrapper still invokes the original browser test rather than removing the real gate.
- **No changes to live chat provider, account-security logic, seven-page UI, Islamic-only policy or the v129 static/PWA bytes.** The latest website preview included in the v130 package remains labelled v129. No new website redesign is claimed.

## Verified in this environment

- Offline source regression: **295/295 suites**, **105,006,533 / 105,006,533 assertions**. A high share is artificial repeated cases.
- v130 new launch-truth suite: **50/50**; historical 100-point audit: **100/100**.
- Static redesigned Chromium interactions: **29/29**.
- TypeScript/TSX transpile-only syntax scan: **157 files** with zero syntax diagnostics; not full semantic typechecking.
- Heuristic secret scan: PASS; release config: **18/18**.
- Readiness report: **7/9 local artifacts** found, but `locked_dependencies`, `production_bundle`, `https_staging_config` missing/blocked. Default readiness exit 2 is expected safety behavior.
- Real Chromium SW offline reload: **BLOCKED** (browser opened `chrome-error://chromewebdata/` on local navigation). CI must keep this red until it passes.
- Npm registry DNS: `EAI_AGAIN`; no real `npm ci`, React build, Vitest, or compiled browser verification.

## Next action for operator or network-connected CI

1. On a secure, network-enabled pinned Node 22 runner, run `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, `npm run verify:dist`, and `npm run smoke:browser`. **Do not skip failed CI gates.**
2. Use a newly created disposable PostgreSQL/Supabase environment to verify migrations/RLS, account A/B recovery and deletion, 5-of-6 attempt throttling, recent-login AMR and backup retention behaviour. Never test deletion on a real member's account.
3. Confirm the exact deployed Git revision and run the read-only live staging checks against a **private reviewed HTTPS origin**. Test a provider-backed Islamic query and citations without personal data.
4. Obtain approved mosque-source provenance, independent Islamic/safeguarding review, accessibility, privacy and retention sign-off before public launch. No official mosque endorsement claimed.

These are technical proofs and honest blockers, not suggestions to create fake green numbers or more meaningless synthetic tests.
