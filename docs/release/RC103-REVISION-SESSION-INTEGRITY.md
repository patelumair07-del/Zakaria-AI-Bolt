# RC103 — Revision session integrity

RC103 continues the private, user-supplied-note revision studio from RC102.

## Changes

- Progress now counts unique cards visited during the current run. Moving backwards does not reduce the count or falsely label the current position as total progress.
- Restarting a session resets navigation and viewed-card progress but preserves the learner's optional self-checks.
- A separate, clearly named **Clear self-checks** action performs the destructive reset explicitly.
- Shuffling starts a fresh viewed-card count while keeping ratings attached to their stable card IDs.
- Adds a learner-selected study-area label for Hifz, Sabqi, Manzil, Alimiyyah, Sanatayn, Naazirah, Arabic, Dawah & Tabligh, or general revision. The label is organisational only and does not imply an official syllabus or generate religious content.
- Validates the study-area value at runtime as well as in the TypeScript UI contract.
- The stale-deck warning now names study-area edits as well as note/title edits, with browser coverage for changing and restoring the selection.
- Adds regression tests for progress calculations: empty records, mismatched arrays, completed-minute totals, and task-weighted overall percentages.
- Adds a separate read-only **My learning progress** dashboard that reads the existing five local course records, summarises checked tasks and planned minutes, updates after an in-app save or cross-tab storage event, and links back to each course.
- Keeps the historical `/progress` engineering-readiness page intact; the new learner dashboard uses `/my-progress` to avoid mixing release metrics with student records.
- Browser acceptance coverage now checks backwards navigation, preserved self-checks on restart, explicit clearing, Hifz label display, rating retention against stable card identity after shuffling, malformed-record isolation, and that corrupt saved data is never overwritten.

## Privacy and religious-content boundaries

- The revision deck's notes, cards, visited state and self-checks remain in React component memory only; the revision studio does not read or write browser storage.
- The separate learner dashboard reads only the five existing local course-record keys. It performs no writes, record creation, migration, network request, upload, AI call, analytics or account persistence.
- Prompts are generic and derive no religious answer, ruling, citation, Qur'an/Hadith claim, or official syllabus.
- Self-checks remain learner reflection, not teacher assessment or a mastery score.

## Verification

The RC102 workflow reruns were retried. GitHub created fresh job IDs, but every job again completed as failure with empty step arrays. RC103 was then added to both explicit RC44 job allowlists and the PR synchronization event launched the expected Node 22, Node 24, Chromium and build-proof jobs. Those jobs again failed before exposing any steps; attempts to fetch logs returned BlobNotFound. The full build, typecheck, unit suite and Chromium acceptance therefore remain unexecuted. This is not evidence that application tests failed.

Unit coverage has been extended for the new study-area validation and learner-progress aggregation. The earlier isolated RC102 checks are not a substitute for rerunning the changed code. The full repository build, Vitest suite and Chromium browser acceptance have not executed for this latest RC103 head.

## Release boundary

Draft only. Do not merge or deploy until the full application checks execute and pass. No production site, Netlify settings, data formats, server services, AI provider or institutional settings are changed.

## Route identity and browser tabs

- RC103 adds route-specific document titles using the existing Zakaria AI identity. The home route retains the original site title; learner, revision, community, prayer, knowledge and support routes now expose descriptive browser-tab titles.
- The Learning Goals title also follows the selected course query (Hifz, Alimiyyah, Sanatayn, Naazirah / Tajweed, or Arabic foundations), so separate study tabs are distinguishable.
- The learner dashboard's overall saved-progress summary uses a polite live region so updates are announced to assistive technology without forcing focus changes.
- The learner dashboard browser acceptance asserts its exact title, selected-course title and polite live-region semantics; the RC44 all-route browser suite checks that every visited route has a descriptive Zakaria AI title and that non-home routes do not retain the generic home title.
- This is presentation/accessibility-only: no route IDs, saved data, navigation destinations or institutional claims are changed.

 
## RC104 — Original-purpose home architecture

- Re-centres the first screen on the two original product purposes: general Islamic learning and Zakaria community information. The two are visibly distinct rather than blended into one ambiguous assistant.
- Restores a clear, mobile-first entry point with two primary purpose cards, quick find and an expandable secondary tool directory. Secondary tools remain available without competing with the main choices.
- Keeps the five original pathway cards and their existing destinations and interactions intact.
- Makes the local-information boundary visible at the point of entry: public website references and education routes (including Rida Boys and Rida Girls) are directory links, not a live timetable, announcements feed, booking service or institutional endorsement.
- Preserves the existing green-and-cream design tokens, responsive layout, theme support, route identities, personal study tools, About section and existing storage formats.
- Adds a dedicated browser acceptance script for both purpose cards, the five pathways, expandable tool directory, navigation to the community directory, responsive overflow and light/dark appearance across 320px, 390px and 1280px viewports.
- Expands the community source directory with direct Rida Boys High School and Rida Girls High School primary-site links. Their links carry individual 29 November 2026 review dates; the original Zakaria source cohort retains its 25 November review date. The URL policy is an explicit HTTPS host allowlist and exact registered-URL check, not a general external-link allowlist.
- Updates the existing RC52 browser suite to test the new home entry, 11 source records, Education filtering, both Rida entries and per-source review dates. It also continues checking safe external-link attributes, search/reset behaviour, no local-data changes and no unexpected network requests.
- This remains a draft candidate. The new browser script is committed to CI but has not yet executed; full build, typecheck, unit tests and browser acceptance remain unverified because the recent Actions jobs exposed no execution steps or logs.


## RC105 — Reviewed knowledge discovery

- Improves the deterministic reviewed-library search without adding any knowledge records or generating answers.
- Normalises Unicode with compatibility decomposition, combining-mark removal and Arabic tatweel removal before matching. This improves search across Arabic diacritics and accented Latin input while preserving the original displayed record.
- Gives title matches greater weight than body and source metadata matches, adds exact/prefix title phrase boosts, keeps meaningful query coverage, and preserves deterministic ID tie-breaking.
- Continues to quarantine duplicate document IDs and skip malformed records; result limits remain bounded to 1–20 and query terms remain bounded.
- Reviewed results now show the record language, provenance group, primary source, recorded reviewer, approval date and last-checked date together. No review status is inferred from a search ranking.
- Qur’an records expose any recorded translator, edition and language; Hadith records expose any recorded grade and grading source. Missing metadata is shown as not recorded rather than inferred. URL-backed primary sources open as external links with safe link attributes.
- Adds 12 focused regression tests covering title/body ordering, phrase ranking, Arabic diacritics, Latin accent normalisation, stop words, low-coverage rejection, duplicate IDs, malformed records, stable ordering, result limits and invalid queries.
- The new test is under `src/` and is included by the existing `npm test` Vitest run. It has been committed but not executed in this environment. Full typecheck/build and browser acceptance remain unverified.


## RC106 — Reviewed-library coverage transparency

- Adds a fail-closed count of records eligible for end-user search, separately from raw repository inventory. Counts require verified status, complete approval/source metadata, category/provenance agreement and a globally unique non-empty record ID.
- Shows coverage across all eight categories in the reviewed-library interface, with a clear empty-corpus message. Pending drafts and malformed, unapproved, mismatched-provenance or duplicate-ID records do not contribute.
- Keeps the existing intake inventory distinct and explicitly labelled as stored-record counts, not approval counts.
- Extracts a pure coverage counter and tests positive verified records, pending-review exclusion, mismatched provenance, duplicate IDs across categories and the current eight-category empty corpus. Browser assertions cover the zero-record disclosure and category breakdown.
- No knowledge records, learner data, storage keys or server services were added or changed. The feature remains read-only.
- The candidate stylesheet is present only on this feature branch. A candidate-only stylesheet was briefly created on the repository default branch by an omitted branch argument, then immediately deleted; a fresh default-branch fetch confirmed that path is absent. The final intended stylesheet exists on the candidate branch.

## RC107 — Fail-closed knowledge coverage hardening

- Makes the approved-library coverage counter tolerate malformed category modules at runtime. Missing, null or non-array category collections are treated as empty rather than crashing the coverage panel.
- Adds regression cases for malformed module collections and missing/whitespace-only record IDs. Existing cross-category duplicate-ID quarantine remains in place.
- This is defensive validation only: it adds no source records, approval decisions, learner-data writes or server dependencies.
- The implementation and tests are committed to the existing RC103–RC106 candidate branch. They have not yet been executed by the full repository test suite; exact-head typecheck, Vitest, build and browser acceptance remain outstanding.

## RC108 — Personal next-step guidance

- Extends the existing read-only learner dashboard with a contextual next-step suggestion for each course. It identifies the first unchecked item from that course's existing task list, offers a start action when no saved session exists, and gives a neutral review/plan suggestion when all listed items are checked.
- Suggestions are derived from the saved task checkmarks and existing course labels only. They do not write storage, mark tasks complete, infer learning mastery, create a timetable or claim teacher verification.
- Adds pure-helper tests for new sessions, first unchecked tasks, missing checkmarks, all-checked sessions and non-mutation. Extends browser acceptance across three viewport widths (320px, 390px and 1280px) in both light and dark themes, with Hifz, Alimiyyah and empty Arabic-session checks (six viewport/theme combinations).
- Exact-head tests and browser acceptance are still pending because the GitHub Actions jobs have not exposed execution steps. No pass is claimed.


## RC109 — Weekly revision-planner hand-off

- Adds one focused action to the read-only learner dashboard: **Build a seven-day revision plan**. It connects the existing saved-course overview to the existing revision planner rather than creating a duplicate planning workflow.
- Explains that the planner creates a draft for review and that planning does not mark course tasks complete. The dashboard remains read-only; this hand-off adds no storage key, record write, migration, upload, network call or schedule automation.
- Uses the existing theme tokens, a visible keyboard focus treatment and a stacked mobile layout. It is intentionally one action rather than another crowded tool grid.
- Extends the learner-dashboard browser acceptance to assert the action heading, exact `/revision` destination and planning boundary across three viewport widths and both themes. It follows the action into the existing planner and verifies that navigation leaves the synthetic personal-record snapshot unchanged.
- The source and acceptance assertion are committed, but exact-head execution remains pending. No build, typecheck, unit-test or browser pass is claimed.

## RC110 — Read-only learner-dashboard initialisation

- Extends the synthetic learner-dashboard browser acceptance to snapshot every localStorage key and value immediately after fixture seeding and before the React route renders.
- After the dashboard loads, the test compares the complete snapshot and fails if initial rendering adds, removes or changes any localStorage entry. Existing save, cross-tab refresh, malformed-record preservation and planner-navigation checks remain in place.
- This is test-only hardening. No application storage format, learner record, route, or runtime behaviour changes.
- The test is committed but has not executed on the exact candidate head; no pass is claimed.

## RC112 — Home gateway stylesheet and visual direction

- Removes the literal escaped newline sequences accidentally left at the end of the RC104 purpose-gateway stylesheet. The file now ends with ordinary CSS whitespace and a final newline.
- Applies a scoped charcoal, warm-neutral and muted-gold treatment to the RC104 home gateway, including cards, actions, disclosure navigation, focus indicators and preview notes. It does not change global theme tokens or other routes.
- The treatment is an independent design interpretation informed by the public Zakaria Masjid site's emphasis on worship, education, community support and service. It is not official branding, an endorsement or a claim that the concept preview is affiliated with the institution.
- Source read-back confirms the malformed literal suffix is absent and the scoped theme rules are present. No build, browser, accessibility or visual-regression pass is claimed; these still require execution on the exact candidate head.
- No learner data, storage keys, routes, server services, live-site configuration or deployment settings were changed.

## RC113 — Simplified home hierarchy and dedicated destinations

- Keeps the existing welcome hero and two primary RC104 purpose cards as the main home experience. The longer chat, five-pathway explorer and project information sections now sit behind one clearly labelled, keyboard-accessible disclosure, collapsed by default.
- Hash destinations for `#chat`, `#explore` and `#about` open the disclosure before the existing anchor-scroll behaviour runs.
- The `/ask`, `/explore` and `/about` routes now show their relevant section as a dedicated page instead of stacking all three sections together. Their existing component behaviour and navigation destinations are retained, and each page keeps the limited-preview / RC31 parity boundary note.
- Extends the RC104 browser acceptance script to check the default collapsed state, keyboard-operable disclosure interaction, preservation of all five pathway cards, and separation of the three dedicated destinations. Existing viewport/theme and no-external-request checks remain.
- The source and acceptance assertions are committed. On the exact candidate source files, `node --check` passed for the browser acceptance script and eight narrow source invariants passed (CSS suffix/newline/brace balance, scoped palette, disclosure, dedicated route branches, preview boundary and browser assertions). These are static checks only; they do not compile the TSX app or execute browser behaviour.
- The connected Chromebook workbench is a curated subset, not a full checkout; Git, TypeScript/esbuild, Playwright and Chromium are unavailable, and only about 320 MB RAM was free. The workbench explicitly advises against installs/builds below 500 MB, so no packages were installed and no partial or misleading build was attempted.
- Latest GitHub Actions Build Proof, RC44 and RC90 Windows jobs all failed before exposing executable steps (`steps=null`, `logs_url=null`). Their failure cause is unestablished. Full build, typecheck, complete unit tests and Chromium acceptance remain unverified.
- No learner records, localStorage keys, data formats, network services, routes beyond presentation composition, live-site settings or deployment state were changed.

## RC114 — GitHub Actions runtime alignment and CI diagnosis

- Audited all five workflow files on the candidate branch. The RC44 and RC90 branch allowlists include `feature/rc103-revision-session-integrity`; the Build Proof workflow accepts pull requests without a branch filter. GitHub created and scheduled jobs for all three workflows on the candidate, so the observed failures are not explained by an unrecognised workflow YAML file or a missed branch trigger.
- The latest three workflows completed in approximately 2–4 seconds. Their job records have empty `runner_name` and `runner_group_name`, `steps=null`, and no logs URL. This is strong evidence that jobs failed before a runner was allocated; it does not establish the underlying GitHub-side cause.
- Found JavaScript actions still declaring Node 20: RC44's old upload-artifact pin, and the Build Proof workflow's checkout@v4, setup-node@v4 and upload-artifact@v4 references. GitHub removed Node 20 from hosted runners on 23 September 2026; those actions are forced onto Node 24. This is a compatibility/maintenance issue, not evidence that it caused the pre-runner failures.
- Updated RC44 and Build Proof to immutable, verified Node 24 action commits: checkout v6.0.0, setup-node v6.4.0 and upload-artifact v6.0.0 where used. Their upstream action metadata was fetched and checked to confirm `runs.using: node24`.
- The other workflows already use Node 24-compatible checkout v5.0.1 / setup-node v6.4.0 pins. No trigger, branch filter, build command, app source, data or deployment setting was changed.
- These workflow changes have not yet been proven by a successful runner execution. Full build, typecheck, unit tests and Chromium acceptance remain blocking release gates.
