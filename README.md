# Zakaria AI

**Independent Islamic learning and community companion — RC114 candidate**

Zakaria AI is an independent concept and learning companion for the Zakaria community in Savile Town, Dewsbury. It is not official masjid software and does not imply endorsement, approval or authorship by Zakaria Masjid, its committee, an Imam, a Mufti or any scholar.

> **Release status (29 November 2026): not production-ready.** RC103–RC114 is an open draft pull request (#31) on the existing revision-integrity branch. It has not been merged or deployed. This candidate is not established as the source of the public preview.

## What this candidate contains

- **Original-purpose home:** two clearly separated entry points for general Islamic learning and Zakaria community information; quick find and an expandable tool directory; the original five pathway cards remain intact.
- **Personal study workspace:** Hifz, Sabqi, Manzil, Alimiyyah, Sanatayn, Naazirah/Tajweed and Arabic course records; course portfolios, Hifz practice/review, a read-only Today overview, course-specific revision-calendar links and read-only next-step guidance based on saved task checkmarks, with a direct hand-off to the seven-day revision planner.
- **Adaptive seven-day revision studio:** reads compatible saved course tasks, supports balanced rotation or course-first scheduling, respects daily time budgets and continuous-block limits, shows unscheduled work, and breaks the workload down by course. Exported plans are private plaintext files. The planner does not mark tasks complete or write study records.
- **Dawah and Tabligh preparation:** six optional topics covering personal qualities, Taleem, Mashwarah, Gasht, Khurooj and responsible sharing; Gasht preparation variants, private Mashwarah agenda, personal packing checklist, plus a private conversation and follow-up planner with source-check prompts and respectful boundaries. Local arrangements are not invented, and the new planner is browser-local with explicit saving and export.
- **Prayer and community information tools:** personal Salah planning, Jamaat/source information, a dated public-source directory including the Rida Boys and Rida Girls primary websites, visitor preparation and community navigation. Source links are not a live timetable or official announcements feed.
- **Knowledge and source tools:** Qur'an reference finding, scholar-question preparation, source-review checklists and a deterministic multilingual reviewed-library search with provenance, translation/grading metadata and last-checked dates. The eight-category approved corpus is transparently counted and currently empty; no religious answers are fabricated. These tools do not issue religious rulings or replace qualified scholarly review.
- **Personal data tools:** local study records, privacy/help guidance and encrypted backup workflows. The encrypted RC9-compatible format accepts the original seven record types plus the new private Dawah conversation plan; the prayer timetable remains optional, and older seven-record backup files remain supported. Browser storage is origin-specific; a downloaded HTML file, preview domain and production domain do not share localStorage automatically.
- **Feature roadmap:** 300 tracked records from three distinct source cohorts (100 original requirements, 120 historical proposals and 80 later proposals), with cohort, category, status and text filters.
- **Release readiness:** a current-candidate register covering 12 gates. Historical test reports and planning percentages are not treated as current release evidence.

The React app also retains links to the 24 historical RC31 destination identities and a preserved fallback path. A matching URL or rendered React page does **not** certify original feature parity or saved-data compatibility. At this checkpoint, none of the 24 identities is parity-certified.

## Identity and content safeguards

- Zakaria AI is software, not an Imam, Mufti, scholar or human adviser.
- It must not invent Qur'an verses, hadith, quotations, religious rulings, local prayer times, Jumu'ah times, announcements, programmes, contacts or community services.
- Official local information must remain clearly distinguished from general Islamic information.
- Questions requiring religious judgement must be referred to a qualified scholar.
- Do not describe the product as institutionally approved or endorsed without explicit committee authorisation.
- AI, account, timetable, publishing and external-service features must remain visibly identified as preview/staging capabilities until their own acceptance gates pass.

## Data and privacy boundaries

- The Today overview reads saved study records and does not write, delete or migrate them.
- The adaptive revision planner loads compatible local study records, checks that its source snapshot has not changed, and refuses to export a stale plan. It does not change completion flags.
- Local browser storage is tied to the website origin and browser profile. Moving between Netlify, another domain, a downloaded HTML file or a different browser does not automatically move records.
- Backups should be treated as sensitive personal data. Keep encryption, restore validation and explicit user confirmation in place.
- The RC44 full-acceptance workflow sets staging flags to disabled for authentication, live AI, vault and timetable features. Passing a synthetic test is not evidence of real account isolation or live-service authority.

## Development

The project uses React 18, TypeScript and Vite 6.

Requirements: Node.js 22.16.0 or Node.js 24, with npm.

```bash
npm ci --no-audit --no-fund
npm run typecheck
npm test
npm run build
npm run preview
```

Useful focused regression suites from earlier milestones and the current RC114 candidate:

```bash
node scripts/rc98-roadmap-filter.test.mjs
node scripts/rc98-study-plan.test.mjs
node scripts/rc98-launch-readiness.test.mjs
node scripts/rc98-dawah-conversation.test.mjs
node scripts/rc97-release-readiness.test.mjs
```

The focused RC98 historical suites, RC103 learner-dashboard suite and RC104 purpose-gateway suite are committed to the candidate. They must still be executed on the exact latest branch head; do not infer a pass from their presence in the repository.

## Launch gates

All of the following require evidence tied to the exact commit under consideration:

1. Locked dependency install, TypeScript, unit tests and reproducible production build.
2. Full browser acceptance across all current routes and critical interactions.
3. Exact-candidate hosting and protected deployment verification.
4. Authorised rollback rehearsal.
5. Real two-account identity isolation, sign-out and session-change acceptance.
6. Operational privacy, security and incident-response review.
7. Physical-device, responsive and accessibility acceptance.
8. Original feature and saved-data parity across all 24 RC31 destinations.
9. Qualified scholarly and educational review of religious content.
10. Authorised live AI and reviewed source pipeline, if enabled.
11. Authorised timetable and publishing workflows, if enabled.
12. Explicit institutional release permission.

The release gate intentionally fails closed when evidence is missing, stale or unsuccessful. A checklist result is not itself an independent audit or production approval.

## Current release blockers

- PR #31 is still draft and unmerged: `feature/rc103-revision-session-integrity` → its RC102 parent branch. It includes RC103 learner progress, RC104 purpose-led home work, RC105–RC110 reviewed-knowledge and learning-integrity work, RC112 home-gateway stylesheet/theme correction, RC113 simplified home hierarchy with dedicated Ask, Explore and About destinations, and RC114 GitHub Actions runtime alignment.
- The public site at [zakariaai.netlify.app](https://zakariaai.netlify.app/) currently identifies itself as **Zakaria AI — Community Concept Preview**. Its page describes scripted AI examples and in-memory demo interactions. Its Netlify-linked repository, production branch, build settings and deployed commit have not been verified.
- The repository default branch is `main`; this candidate README and implementation are on the private draft feature branch only.
- On the RC113 source files, the local workbench passed `node --check` for the updated browser script and eight narrow static source invariants. This is not a TSX compile or browser pass.
- The connected Chromebook workbench is a curated subset, not a full checkout; Git, TypeScript/esbuild, Playwright and Chromium are unavailable, and available RAM was approximately 320 MB. The workbench guardrail prohibits installs/builds below 500 MB, so no install or build was attempted.
- The latest Build Proof, RC44 and RC90 Windows Actions jobs failed in approximately 2–4 seconds with empty runner identity, `steps=null` and `logs_url=null`, indicating failure before runner allocation. The exact GitHub-side cause is not established. RC114 updates remaining Node 20 action references to verified Node 24 pins; successful execution is still unverified. Full build, typecheck, unit and Chromium acceptance remain outstanding.
- Full React/Vite typecheck, complete Vitest suite, browser/Chromium acceptance, Windows verification, physical-device accessibility checks and exact RC31 parity remain outstanding.
- Real two-account Supabase RLS acceptance, live AI, authorised timetable/publishing and committee approval remain outstanding.

## Release policy

Keep this branch private and the PR in draft until exact-candidate build, tests, browser acceptance and release-gate evidence are complete. Do not merge, deploy to Netlify, change production data, run migrations, activate providers, incur paid AI usage, publish institutional content or imply committee approval without the required explicit authorisation.
