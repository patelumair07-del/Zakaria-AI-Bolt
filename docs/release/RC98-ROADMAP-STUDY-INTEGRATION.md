# RC98 roadmap and study integration checkpoint

Date: 28 November 2026  
Repository: `patelumair07-del/Zakaria-AI-Bolt`  
Base branch: `release/rc97-release-readiness`  
Base commit: `573668b89629a2a4a6922a5cb6efeab84a2917c0`  
Integration branch: `integration/rc98-roadmap-study-workflow`

## Scope

This candidate integrates the recovered project catalogue and study-navigation work onto the later RC97 readiness line. It does not replace the RC97 release gate or its existing route-uniqueness work.

- Restores the historical 100-requirement and 120-proposal catalogues and preserves the existing 80-proposal cohort: 300 tracked entries across three distinct origins.
- Adds cohort, category and status filtering to the roadmap, with a bounded initial list and explicit status caveats.
- Adds a dedicated Help & Privacy route. The original `/help` destination no longer aliases encrypted backups; `/backup` remains the separate encrypted-backup tool.
- Adds course-specific revision-calendar links to Today cards. The existing `alim` saved-record identifier maps to the calendar's `alimiyyah` option; the other four course identifiers map directly.
- Validates calendar course query values and defaults unknown or missing values safely to Hifz.
- Extends the adaptive seven-day planner with per-course totals for unfinished workload, scheduled minutes and remaining minutes; the same breakdown is included in the private plaintext export. Completed tasks remain excluded and no saved study record is written.
- Adds a current-candidate launch register to the progress dashboard. It enumerates all 12 release gates and keeps each explicitly unverified; historical RC50–RC52 and RC49 evidence is not promoted to an RC98 pass. The panel also displays the verified Netlify concept-preview mismatch.
- Expands the existing Dawah & Tabligh workflow with a private conversation and follow-up planner: bounded context/topic/source/questions/next-step/reflection fields, consent and respectful-boundary prompts, scholar referral, explicit local save, cross-tab conflict protection, reload and local plaintext export. Promotes `/activities` to a primary home shortcut. Updates the existing Dawah roadmap entry without changing the 300-entry catalogue total; integrated/proposed status counts are adjusted accordingly.
- Extends the existing RC9 AES-256-GCM encrypted backup contract to include the new conversation plan as an eighth supported record type. The five study records and original Dawah checklist remain unchanged; optional prayer records remain opt-in; older seven-record backups are still accepted. Adds the plan to the privacy inventory and backup change detection. Adds regression coverage for 7-key backward compatibility, 8-key round-trip, missing-only restore and the updated record-count ceiling. The encryption envelope, KDF, cipher, AAD and legacy record formats remain unchanged.
- Adds a 17-assertion Node regression suite for Dawah planner schema, limits, malformed records, export and stale-tab write protection; wired into RC44 and RC90. The RC90 PowerShell workflow step's malformed multiline command was repaired as part of this integration.
- Expands Dawah & Tabligh preparation with a private conversation/follow-up planner, six bounded text fields, source-check prompts, consent/respect/referral boundaries, explicit local save, cross-tab conflict blocking, reload and plaintext export. Adds a primary home shortcut and updates the existing roadmap record without changing the 300-entry cohort counts.
- Adds a 17-assertion focused Node regression suite for Dawah planner schema validation, field bounds, malformed data, export content, persistence and stale-tab conflicts; wired into RC44 and RC90. Also repairs the Windows workflow's malformed multiline `run` declaration discovered during this change.
- Updates the study planner's `.d.mts` return type for the new per-course workload data and adds a strict declaration contract for the release-gate module, so the UI changes are covered by TypeScript rather than relying on implicit `any`.
- Replaces the branch README's outdated frontend-only description with an RC98 candidate guide covering the current feature set, local data boundaries, build/test commands, release gates and explicit production blockers. The default `main` README remains unchanged until a reviewed merge.
- Keeps local study data read-only in Today. No automatic migration, storage write, cloud sync, or remote request is introduced by these links.

## Verification performed

- Combined RC97 release-readiness and RC98 roadmap-filter Node suites: 24/24 passed on source copied back from this integration branch (18 release-gate/route checks + 6 pure catalogue-filter checks).
- Catalogue integrity: 100 + 120 + 80 = 300; 300 unique IDs; required fields present.
- Course deep-link mapping: all five supported courses resolve; unknown and missing values safely default to Hifz.
- Runtime route-registry check: `/help` resolves to the dedicated Help destination, while `/backup` is not treated as a legacy Help alias and remains explicitly handled by the App backup route.
- Extracted catalogue filtering into a pure helper and tested unfiltered totals, all three cohort boundaries, intersecting status/category filters, case-insensitive ID/route/acceptance search, whitespace handling and invalid filters.
- Added a 23-assertion deterministic study-planner suite covering balanced rotation, course-first ordering, split blocks, partial capacity, zero-minute rest days, empty selected courses, per-course totals, export contents, sparse arrays, duplicate tasks, malformed dates and invalid settings. Wired it into RC44 and RC90 CI. Local execution remains pending because the connected Chromebook verification command has not returned; the latest hosted jobs also failed before exposing any steps.
- The first RC97 test pass exposed a test-parser limitation: the route registry uses compact comma-separated entries, while the test only recognised line-start entries. The parser was corrected and the complete 18-test suite rerun successfully.
- Separate RC95/RC96 workbench baseline: 15/15 combined migration/archive/bundle tests, 11/11 chat security/source checks, 23/23 source fingerprints, and 8/8 synthetic auth/vault/timetable tests passed. These are baseline evidence from the RC96 workbench, not tests of every RC98 UI file.

## Not verified

- Full React/Vite TypeScript build and full Vitest suite on this branch, including the new 23-assertion planner suite and 15-assertion fail-closed release-gate suite.
- Real browser/Chromium interaction, responsive visual QA, keyboard/screen-reader acceptance, or Windows acceptance.
- Original RC31 feature/storage parity across all 24 identities.
- Real two-account Supabase RLS acceptance, live timetable authority, live AI, or committee approval.
- Netlify production identity or deployment state. A read-only fetch of `https://zakariaai.netlify.app/` returned the title `Zakaria AI — Community Concept Preview` and describes scripted AI examples and in-memory demo interactions. This does not match the React app's repository `index.html` (`Zakaria AI — Dewsbury`, loading `/src/main.tsx`). No Netlify deployment source, linked repository, deployed commit or deploy configuration has been established. Treat the public concept preview and this React candidate as separate until Netlify ownership/configuration is inspected.

GitHub-hosted React, Chromium and Windows workflows have recently failed before exposing any job steps. On the latest exact-head check, five jobs completed as failures one to two seconds after their start timestamps; step lists and logs were unavailable. The cause remains unknown; this is not evidence that the source passed or failed its tests.

## Release boundary

This is an integration candidate only. No merge, Netlify deployment, database migration, Edge Function deployment, provider activation, billing change, institutional publication, or production data mutation was performed. Keep the PR in draft until full build, browser and release-gate evidence is available.
