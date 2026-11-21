# Zakaria AI — internal advanced development statistics (v159)

**Updated:** 5 November 2026. **Branch:** `zakaria-v158-privacy-navigation-release-qa`, draft PR #20, based on PR #19.

This is an **internal engineering report** for the project owner, not a public-facing website widget. No individual student/account details are collected. Use `npm run stats:advanced` to regenerate code-derived figures. A linked requirement is **not** automatically a completed feature.

## Verified scope and feature-register progress

| Scope indicator | Progress bar (20 slots) | Measured count | Interpretation |
| --- | --- | ---: | --- |
| Seven primary navigation destinations declared | ████████████████████ | 7 / 7 | Pages defined in React navigation, not live production signoff |
| Four distinct student courses in checkmark schema | ████████████████████ | 4 / 4 | Hifz, Alim, Sanatayn, Foundations; separate in-memory progress |
| Optional practice-checkmark slots available | ████████████████████ | 12 / 12 | Four sets of three booleans, **not** student achievement |
| Original requirements with a linked page | ██████████████░░░░░░ | 71 / 100 | **Only page association**, not 71 delivered features |
| Original requirements with an official-source link | █░░░░░░░░░░░░░░░░░░░ | 6 / 100 | Reference link, not verification of dynamic facts |
| Original requirements still marked planned | █████░░░░░░░░░░░░░░░ | 23 / 100 | Not implemented in original register |
| Proposed extension backlog catalogued | ████████████████████ | 120 / 120 | **All 120 are PROPOSED, none counted as shipped** |

The 100 original + 120 proposed items total **220 tracked requirements**, *not 220 working features*. The original status breakdown is 71 linked-page + 6 official-source + 23 planned = 100.

## Verified engineering checks

At the baseline v158 commit `de7eaf284d356161c8644743314d5bc193aaaaa0`:

| Check | Outcome | Evidence |
| --- | --- | --- |
| GitHub general CI | **PASS** | https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/42026371557 |
| Real React/Vitest/TypeScript/Vite/Chromium workflow | **PASS** (Node.js 22 and 24) | https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/42026371275 |
| Disposable PostgreSQL migrations/RLS CI job | **PASS** (synthetic test database, not a live Supabase account test) | General CI run above |
| Static/PWA Chromium verification in CI | **PASS** (static test site, not proof of a deployed domain) | General CI run above |

Changes **after** that baseline include a late notebook-backup import account-switch guard and this stats reporting. Their pass status must be established from a **new full CI run**, not inherited from the older passing commit.

### Release-gate progress (gate count, **not** launch-readiness percentage)

| Release gate | Status |
| --- | --- |
| 1. Locked dependency install, real Vitest, TypeScript and production build | Baseline passed |
| 2. Real compiled React Chromium checks | Baseline passed |
| 3. Database RLS **and live real-account Auth/account isolation** | **Partial:** disposable DB tests passed; live staging account flow unverified |
| 4. Private HTTPS staging verification, headers, CORS, provider scope | Not fully validated |
| 5. Qualified Islamic and safeguarding review + mosque fact approval | Pending |
| 6. Explicit owner production authorization | Not given |

**2 / 6 full-product release gates met in the baseline evidence**: ███████░░░░░░░░░░░░░ (33% of counted gates, **not** LPR%).

## IP vs LPR — do not confuse these

- **IP (Implementation Progress): not reliably measurable as one percentage yet.** To produce a defensible number, every requirement needs an acceptance criterion, a test/evidence link and a reviewed `implemented / partial / proposed / blocked` status. The 71 linked-page entries do not satisfy this.
- **LPR (Production Launch Readiness): not reliably measurable as one percentage yet.** The 2/6 gated count above is useful as a *milestone count*, not a statistical confidence score or a launch approval.
- Earlier subjective planning values near **IP 99.2%** and **LPR 55.5%** are historical and must **not** be silently carried forward as current verified scores.

## Work done in the v158–v159 continuation

1. Opt-in saved-checkmark writes and deletes require verified browser-storage readback.
2. Cross-tab consent changes pause automatic re-saving until the student opts in again.
3. Notebook edits and deletion confirmations verify persistence.
4. Student notebook imports are guarded against asynchronous sign-out/account switches, with an account snapshot checked at the parent mutation boundary.
5. Encrypted backup downloads are cancelled if the notebook workspace changes during encryption.
6. Saved notebook UI gained sort modes, unchecked filter and a reset control.
7. Internal IP/LPR indicators were removed from public Home; this report remains internal.

## Known blockers and honest limitations

- No authorised production launch or confirmed public website domain.
- No verified *live* Supabase account-switch/safeguarding exercises and no private HTTPS full-service acceptance certificate.
- A bound citation URL is not proof of scholarly approval. Religious sources, hadith authenticity/grades, mosque announcements, Rida course availability, prayer and jamaat times still require authoritative editorial review.
- A ZIP, Replit version or interrupted Bolt workspace may diverge from PR #19 and the new draft PR #20; reconcile before merging with `main`.
- Browser localStorage is **not encrypted** and its account-key separation is not a substitute for real authentication boundaries.

**Release rule:** preserve `main` and PR #19; merge only after the latest head CI and editorial/privacy gates are individually reviewed. No deployment or paid provider calls are authorised.
