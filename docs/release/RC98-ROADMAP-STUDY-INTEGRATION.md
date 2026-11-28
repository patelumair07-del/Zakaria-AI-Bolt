# RC98 roadmap, study, Dawah & Tabligh checkpoint

Date: 28 November 2026  
Repository: `patelumair07-del/Zakaria-AI-Bolt`  
Base branch: `release/rc97-release-readiness`  
Base commit: `573668b89629a2a4a6922a5cb6efeab84a2917c0`  
Integration branch: `integration/rc98-roadmap-study-workflow`  
Pull request: [#26 — RC98: study, Dawah & Tabligh, and launch readiness](https://github.com/patelumair07-del/Zakaria-AI-Bolt/pull/26)

## Integrated candidate scope

### Roadmap, routes and help
- Restores the historical 100-requirement and 120-proposal catalogues alongside the existing 80-proposal cohort: 300 tracked entries with unique IDs.
- Adds cohort, category, status and text filtering with a bounded initial list and explicit status caveats.
- Restores a separate Help & Privacy destination at `/help`; `/backup` remains the encrypted-backup tool.
- Preserves the RC97 route registry and fail-closed release gate. No RC31 route is marked parity-certified.

### Study and learning
- Today cards deep-link into the relevant course revision calendar. The existing `alim` identifier maps to `alimiyyah`; other course IDs map directly. Unknown or missing values safely default to Hifz.
- Extends the adaptive seven-day planner with balanced rotation or course-first ordering, split blocks, daily capacity, unscheduled work and per-course totals for total, planned and remaining minutes.
- The planner does not mark tasks complete or write study records; exports are explicitly user-triggered plaintext.
- Keeps the wider learning scope in place: Hifz, Sabqi, Manzil, Alimiyyah, Sanatayn, Naazirah/Tajweed, Arabic, Hifz practice/review, course portfolio, Qur'an references, Hadith study, duas, source review, scholar-question preparation, Salah/Jamaat information, community and Rida/education pathways.

### Dawah & Tabligh
- Retains all six existing preparation areas: personal qualities reflection, Taleem, Mashwarah, Gasht, Khurooj and responsible Dawah sharing, including the existing Gasht variants, private Mashwarah agenda and personal packing checklist.
- Adds a private conversation and follow-up planner with bounded context, topic, source, questions, next-step and reflection fields.
- Adds prompts for source checking, consent, respecting a refusal and referring specialist religious questions to a qualified scholar. It is not a script, Fatwa tool, official itinerary or organiser-approved programme.
- The new planner uses explicit local saving, stale-tab conflict blocking, reload, before-leaving warnings and an explicit confirmation before plaintext export. It does not transmit data or ask users to enter other people's identifying details.
- Promotes `/activities` to a primary home shortcut and updates the matching existing roadmap item without changing the 300-entry catalogue total.

### Personal data and encrypted backup
- Adds the new conversation plan as an eighth supported record type in the existing RC9 AES-256-GCM encrypted backup.
- Keeps the original five study records and original Dawah checklist formats unchanged. Prayer records remain optional. Older seven-record backup files remain accepted.
- The encryption envelope, AES-GCM cipher, PBKDF2-SHA256 KDF, iteration count, AAD and existing record schemas are unchanged.
- Adds the new record to the read-only privacy inventory and backup change detection. Invalid or oversized plans are blocked rather than overwritten.
- Missing-only restore semantics remain in place; conflicts are not overwritten.

### Release readiness and documentation
- Adds a current-candidate register for all 12 release gates. It keeps each gate unverified and does not promote historical RC50–RC52 or RC49 evidence to an RC98 pass.
- Replaces the branch README's prototype-only description with the RC98 feature, privacy, development and launch-readiness guide. The default `main` README remains unchanged.
- Updates RC44 and RC90 workflow eligibility for the integration branch. Repairs the RC90 multiline PowerShell test command and adds the focused Dawah regression script to both workflows.

## Verification performed

- Combined RC97 release-readiness and RC98 roadmap-filter Node suites: **24/24 passed** against source copied back from this integration branch (18 release-gate/route checks + 6 catalogue-filter checks).
- Catalogue integrity: **100 + 120 + 80 = 300**, with 300 unique IDs and required fields.
- Course deep-link mapping: all five supported course options resolve; invalid/missing values default to Hifz.
- Route-registry runtime check: `/help` resolves to Help & Privacy; `/backup` is not aliased to Help and remains explicitly handled by the App backup route.
- Roadmap filtering checks cover all cohorts, intersecting category/status filters, case-insensitive ID/route/acceptance search, whitespace and invalid filters.
- The route-registry test parser was corrected after it failed to recognise compact comma-separated entries; the full 18-test route/release-gate suite was rerun successfully.
- Separate RC95/RC96 workbench baseline: 15/15 migration/archive/bundle tests, 11/11 chat security/source checks, 23/23 source fingerprints and 8/8 synthetic auth/vault/timetable tests. These are baseline checks, not full RC98 application acceptance.

## Added but not yet executed on the exact candidate

- 23-assertion adaptive study-planner Node suite.
- 15-assertion release-gate Node suite.
- 24-assertion Dawah conversation Node suite, including schema bounds, malformed records, explicit save, storage rollback, stale-tab conflict protection and static checks that the home shortcut, activities page, encrypted backup and privacy inventory are connected.
- Updated Vitest coverage for the eight-record backup round-trip, seven-record historical compatibility, missing-only restore and privacy inventory.
- Full React/Vite typecheck, complete Vitest suite, production build and Chromium acceptance.

The connected Chromebook verification device did not return a result and subsequently timed out. GitHub Actions is also currently failing before runner steps: on the latest exact-head check, all seven jobs across RC44, RC90 and Build Proof failed one to two seconds after starting. Their step lists and logs were unavailable. The cause is unknown; these failures do not prove that the source passed or failed its tests.

## External hosting discrepancy

A read-only fetch of `https://zakariaai.netlify.app/` returned the title **Zakaria AI — Community Concept Preview** and describes scripted AI examples and in-memory demo interactions. This does not match the repository React entry page (`Zakaria AI — Dewsbury`, loading `/src/main.tsx`). The linked Netlify repository, production branch, deployed commit and build settings have not been established. Treat the public preview and this React candidate as separate until the deployment identity is verified.

## Not verified / release blockers

- Original feature and saved-data parity across all 24 RC31 destinations.
- Real browser interaction, responsive visual QA, keyboard/screen-reader and physical-device acceptance.
- Real two-account Supabase RLS acceptance and operational privacy/security review.
- Qualified scholarly review of religious material.
- Live AI, authorised timetable or publishing integrations, if enabled.
- Netlify production source, deploy configuration and rollback rehearsal.
- Explicit committee/institutional permission.

## Release boundary

PR #26 remains draft, open and unmerged. No Netlify deployment, database migration, Edge Function deployment, provider activation, billing change, institutional publication or production data mutation was performed. Keep the branch private and the PR in draft until exact-candidate build, tests, browser acceptance, deployment identity and release-gate evidence are available. A passing checklist is not itself production approval.
