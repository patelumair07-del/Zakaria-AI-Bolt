# Zakaria AI — launch-readiness and integration register

**Evidence snapshot:** 9 December 2026  
**Working integration branch:** `integration/launch-candidate-20261209`  
**Starting head:** AI-quality PR #53 at `bb4f5606aaeea85f60527c6a2f3d3ea51acd62a4`  
**Release decision:** NO-GO for public launch. Private engineering/review only.

This register is deliberately evidence-led. A branch, feature name, source file, test file, mock, static check or draft pull request is not proof that a complete user journey works in a real browser or against the live service it depends on.

## 1. Current source-of-truth position

The repository has accumulated many parallel development branches. The following lineage is established from the open pull-request base/head metadata:

```text
main (historical prototype)
  |
  +-- PR #19 -> PR #20 (v157 -> v158–v164 product work)
                    |
                    +-- PR #42 (product recovery follow-up)
                              |
                              +-- PR #43 (database baseline recovery specification)
                                        |
                                        +-- PR #50 (v158 study-progress backup/restore)
                                        |
                                        +-- PR #52 (integrates relevant changes from #47, #48 and #49 on top of #50)
                                                  |
                                                  +-- PR #53 (AI quality contract and 90-day official-source freshness)
                                                            |
                                                            +-- integration/launch-candidate-20261209 (current consolidation branch)

PR #51 contains launch-readiness documentation based on #50; its documentation is being carried into the launch candidate. Do not separately merge #47–#49 because their selected changes are already represented in #52.

Separate lineages requiring deliberate reconciliation:
- PR #21: RC32 native routes/recovery/authenticated AI boundary, based on main.
- PR #25: original roadmap/history restoration.
- PR #29–#41: RC101–RC125 intelligence, revision, Tabligh, language and chat work.
- PR #44–#45: alternative CircleCI pipeline experiments.

These are not drop-in additions. The RC101–RC125 chat branch has materially different `ChatMessage` status/types and older `use-zakaria-chat.ts` / `ChatSection.tsx` implementations than the v158 application. PR #21 is a separate 278-file React-transition line with its own app, navigation and data modules. Selective feature-porting requires a current-branch design and regression tests; wholesale merges risk replacing newer privacy, source-provenance, account and chat lifecycle behaviour.
```

Important consequences:

1. PR #50 contains its own 13-file v158 change on top of PR #43's recovery base. It does **not** automatically include sibling PRs #47, #48 or #49; PR #52 integrates the selected security changes from those branches.
2. PR #20's large 114-file change and the recovery PRs must be reviewed as a lineage, not independently merged into `main`.
3. PR #21 and PR #29–#41 must not be assumed compatible with the React application merely because their version numbers are higher.
4. No PR should be merged until the chosen integration branch has a reproducible build, executed tests, browser acceptance and a reviewed diff.
5. Preserve all source branches and historical records until a verified integration has been accepted.

The GitHub compare endpoint shows the candidate is a deep descendant of the recovered React lineage and not a small patch against the historical `main` prototype. Keep `main` untouched until the candidate is verified and an explicit integration/release decision is made.

## 2. Evidence status — current snapshot

| Area | Evidence available | Status |
|---|---|---|
| Product scope and navigation | React source and seven primary navigation destinations present on the v158 lineage | Implemented in source; full user journey not re-certified here |
| Student Study Hub | Four tracks and 12 self-ticked progress states; v158 backup/restore source and tests added | Implemented in source; repository test/build/browser execution pending |
| Progress backup privacy | Versioned bounded JSON format; excludes chat, notes, account IDs and session tokens; import preview and explicit confirmation | Source and isolated helper evidence; full app behaviour unverified |
| v158 focused helper | 21/21 copied-helper runtime cases and 13/13 copied-storage checks reported in PR #50 | Isolated harness only; not repository execution |
| v158 smoke suite | 58 checks registered in `verify:offline` and CI | Not executed in the repository environment |
| v158 Vitest suite | 31 tests authored | Not executed |
| Full TypeScript/Vite build | Scripts and CI steps exist | Not verified for this exact candidate head |
| Real browser acceptance | Browser smoke scripts and workflows exist | Not verified for this exact candidate head |
| GitHub Actions | PR runs [#48286927160](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/48286927160) and [#48286926917](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/48286926917), including attempt 2 retries | All required jobs report `runner_id: 0`, empty runner names, zero steps and missing logs (`BlobNotFound`); no application test/build result exists |
| CircleCI alternative | PR #53 adds `.circleci/config.yml` | Latest observed CircleCI check failed; job output is not yet available through the connected tools. No pass is claimed |
| Supabase Auth / RLS / database | Recovery map and candidate SQL/migration safeguards exist in PR #43 lineage | No fresh disposable integration proof; no production migration authorised |
| Live AI provider | Provider and staging paths are gated and have prior staging-auth constraints | Not production-certified; do not enable paid calls |
| Islamic source corpus | Source taxonomy, review workflow and evidence gates exist in feature branches | Qur'an, Hadith and General Islamic Knowledge modules are explicitly empty; Zakaria, Tabligh and Rida use source-linked shared records, not scholarly approval or mosque endorsement; approved reviewed corpus not established |
| Local Zakaria information | Provenance and transparency mechanisms exist | Current facts and mosque authorisation not independently verified |
| Privacy and account isolation | Draft PR #52 combines #47–#49 on top of v158; static source/read-back checks pass | PR #52 remains unmerged; repository tests, full build and real cross-account acceptance remain unverified |
| AI quality and source freshness | PR #53 adds an offline contract suite and 90-day official local-source expiry | 20 AI contract assertions and 49 reviewed-knowledge checks authored; isolated freshness helper check 7/7 passed; GitHub Actions jobs failed with no step data; CircleCI status failed; full repository tests/build/browser checks not yet run; model answer quality still requires a human-reviewed benchmark |
| Safeguarding and governance | Product principles documented | Named reviewers, escalation process and formal sign-off not established |
| Hosting, monitoring and support | Release scripts and staging checks exist | Production operations and support ownership not established |

## 3. Non-negotiable release gates

A gate is PASS only when the evidence is attached to the exact candidate commit and has been reviewed. Anything else remains BLOCKED or NOT VERIFIED.

### A. Source consolidation
- [ ] Select one canonical application branch and document its exact parent SHA.
- [ ] Reconcile PR #47, #48 and #49 with PR #50; resolve conflicts and review the combined security boundary.
- [ ] Review PR #20/#42/#43 lineage and decide which RC feature branches are compatible.
- [ ] Keep the legacy `main` prototype intact until a tested integration is explicitly approved.
- [ ] Remove duplicate or obsolete CI paths only after confirming their coverage is preserved.
- [ ] Record a source-to-feature inventory: shipped, partial, planned, placeholder, broken, unverified.

### B. Reproducible engineering
- [ ] Locked dependency install succeeds on the supported Node matrix.
- [ ] Offline verification, secret scan and syntax checks pass.
- [ ] Full Vitest suite passes on the repository checkout.
- [ ] TypeScript project build/typecheck passes.
- [ ] Vite production build passes.
- [ ] Compiled distribution audit passes; no private keys, source maps or development-only material leak.
- [ ] Dependency advisory review is current and any findings are resolved or explicitly accepted.
- [ ] CI executes real steps on a healthy runner; empty/no-runner failures do not count as a pass.

### C. Browser and accessibility acceptance
- [ ] Real Chromium tests exercise the built application, not a source mock.
- [ ] All seven primary destinations and deep links load without console errors.
- [ ] Desktop and mobile layouts are checked at narrow, medium and wide viewports.
- [ ] Keyboard-only navigation, visible focus, semantic labels, contrast, reduced motion and screen-reader landmarks are reviewed.
- [ ] Auth sign-in, sign-out, session expiry, account switching and recovery are exercised with disposable test accounts.
- [ ] Saved chat export/import, deletion, study progress export/import, consent withdrawal and page-exit/BFCache behaviour are exercised.
- [ ] Failed network, rate limit, provider timeout, malformed response and retry/stop states are tested.
- [ ] No real member data is used in test fixtures or screenshots.

### D. Islamic knowledge and AI governance
- [ ] Every Qur'an reference resolves to an approved canonical source and exact verse metadata.
- [ ] Every Hadith record includes collection, reference, source provenance and an appropriately qualified grading where available; uncertainty is shown rather than hidden.
- [ ] No answer invents Arabic text, translations, narrations, authenticity grades, consensus or rulings.
- [ ] Retrieval returns the exact reviewed evidence used by the answer; source-sensitive answers fail closed when evidence is missing.
- [ ] General Islamic information is distinguished from Zakaria-specific local facts.
- [ ] A qualified reviewer has reviewed the corpus, answer policy, representative outputs and escalation rules.
- [ ] The product clearly states that it is not an Imam, Mufti or scholar and routes personal fatwa questions to qualified people.
- [ ] Urdu/Arabic ambiguity is handled conservatively; the system asks for clarification instead of guessing.
- [ ] AI provider identity, model, retention, region, data flow, budget cap, rate limit and incident controls are documented and tested.
- [ ] No paid provider call is made without an explicit, bounded, owner-approved staging test.

### E. Zakaria and community information
- [ ] Masjid identity, address, contacts, prayer/Jumu'ah information, programmes and services are verified with an authorised source.
- [ ] Every local item has owner, source URL/document, last-verified date, expiry/review date and publication status.
- [ ] Stale or expired information is automatically hidden or clearly marked.
- [ ] No announcement, timetable, contact or endorsement is fabricated.
- [ ] Written permission exists for any official branding, name, logo, data, announcements or implied affiliation.
- [ ] Rida Boys/Girls content has age-appropriate safeguarding, moderation and data-minimisation review.

### F. Privacy, security and safeguarding
- [ ] Supabase RLS is enabled and tested for every user-owned table and every relevant role.
- [ ] Cross-account read/write/delete tests prove that one account cannot access another account's data.
- [ ] Public keys only are shipped to browsers; service-role/provider secrets remain server-side.
- [ ] Account deletion, bounded request parsing, abuse controls and retention/deletion semantics are tested end to end.
- [ ] Cookies, localStorage, analytics, logs, backups and AI requests have documented data inventories and retention periods.
- [ ] Consent is granular, understandable, reversible and not bundled with unrelated actions.
- [ ] Privacy notice, terms, safeguarding policy, complaints route and incident-response owner are ready.
- [ ] A qualified privacy/safeguarding review is complete before real community use.

### G. Operations and release authority
- [ ] Private staging is deployed from the exact reviewed commit with HTTPS and secure headers.
- [ ] Rollback, backup restore and recovery procedures are rehearsed.
- [ ] Monitoring, error reporting, alert ownership and support response windows are established.
- [ ] Domain, hosting, billing, provider spend limits and account access are controlled by the project owner.
- [ ] A small opt-in pilot has written scope, participant consent, support contact and a stop/rollback plan.
- [ ] Zakaria Masjid permission/endorsement is accurately represented; no implied endorsement.
- [ ] The project owner explicitly approves the release after all evidence is reviewed.

## 4. Staged release policy

| Stage | Entry conditions | Permitted use |
|---|---|---|
| Engineering preview | Build and static checks pass; no real member data | Developers only; synthetic data |
| Private test | Full test/build/browser checks pass; isolated backend and test accounts | Invited testers; synthetic or explicitly approved test data |
| Controlled community beta | Islamic, privacy, safeguarding and local-content reviews complete; owner and relevant community permission; support/rollback ready | Small opt-in group with clear limitations and feedback route |
| Public release | All gates above pass; monitoring/support and legal/privacy materials live; explicit approval | Public use within published scope |

No stage is earned by a feature count, a version label, a draft PR, or an estimated percentage.

## 5. Immediate execution order

1. Preserve the original branches and use `integration/launch-candidate-20261209` as the single working candidate; the branch starts from #53 and carries the launch register/README from #51.
2. Verify the merged lineage and review the combined security and source-freshness diffs; do not merge #47–#49 separately.
3. Diagnose the failed GitHub Actions and CircleCI jobs from actual runner logs; restore one reliable CI route.
4. Run the locked install, offline suite, Vitest, typecheck, build, distribution audit, PostgreSQL migration tests and real browser checks on the exact same candidate commit.
5. Fix every observed regression and repeat the affected suites plus full regression suite.
6. Only then begin disposable Supabase end-to-end testing and a zero-spend AI staging proof.
7. Build and review the Islamic source corpus and verify local community facts with authorised people.
8. Complete privacy/safeguarding review and a controlled beta.
9. Public launch remains blocked until owner approval.

Human approvals that cannot be automated are tracked in [issue #54 — Human sign-off required for Islamic knowledge and community beta](https://github.com/patelumair07-del/Zakaria-AI-Bolt/issues/54). The issue covers qualified Islamic reviewers, source hierarchy, mosque authorisation, youth safeguarding, privacy ownership and explicit pilot/public-release approval.

## 6. Current decision

**NO-GO for public launch.** The current evidence supports continued private engineering and review only. The candidate is now consolidated as a working branch, but its complete automated checks have not run successfully. The most valuable work is CI recovery, full browser acceptance, and qualified content/governance review—not another batch of speculative features.

This document records the state observed on 9 December 2026. Update it only when new evidence exists, and tie each changed status to a commit, test run, reviewer or approval record.
