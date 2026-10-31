# Zakaria AI v154 — merged roadmap and carefully ported UI

**Canonical application**: private React/Bolt repository `patelumair07-del/Zakaria-AI-Bolt`, building on v153. The older standalone v1–v7 HTML downloads are **separate prototypes**; they are retained as reference and are not falsely called merged production code. This release does not rewrite or discard them.

## Verified consolidated history
- Bolt/React v105–v149: original Deen Q&A and citation guardrails, privacy and testing, navigation, separate original seven pages. Earlier commits may contain additional designs not individually reconstructed here.
- React v150: student Hifz / Alimiyyah / Sanatayn / Arabic pathways.
- React v151: chat controls and student self-review.
- React v152: protect active course from reset when selecting it again.
- React v153: original 100-item register and IP/LPR bars (unmeasured).
- Offline HTML v1–v4: design and local proof-of-concept, chat UI, optional local AI server.
- Offline HTML v5–v7: community/Rida education pages, original seven pages, daily optional Salah/amaal ideas, IP/LPR bars, and midnight-progress preservation checks. Historical versions are local prototypes, not GitHub tags.
- React v154: 120 **additional proposed items** (220 tracked total); a linked Zakaria school/masjid directory, session-only manual Salah reminder setup and progress, and a true version-history crosswalk.

## Scope inventory
- `PROJECT_VISION_100.json` and `src/features/original-vision/feature-register.ts` remain unchanged: 100 original requirement IDs and statuses.
- `PROJECT_VISION_220.json` and `src/features/unification/extended-vision.ts` add 120 proposed ideas; **these are not 120 implemented features**. Don't pretend additional concepts all appeared in every historical conversation.
- Rida Boys / Rida Girls / Rida Early Years official sites are linked from Community, with no invented admissions status or fees.
- Manual daily Salah *beginning times* are user-entered and user-confirmed; a real dated timetable must be opened separately. In-page reminders only while the website remains open; browser alerts require explicit permission; never claim backend push, automated live prayer updates or jamaat times.
- Five personal amaals, Qur'an source checks, scholar handoff, account protections and student work stay in existing React tools. v154 doesn't secretly import the offline HTML implementation or change their existing privacy guarantees.
- IP and LPR both remain visible on Home with **Not measured** values. PLR may be a different label: don't infer meanings.
- Before live deployment: owner review, rights to masjid info/recordings, data freshness, test current browser behaviour and prevent regressions.

## Testing and release honesty
- v154 adds a 24-check source/invariant suite to offline aggregator. Existing v103-v153 tests should be retained unchanged.
- Build/Node/Chromium/PostgreSQL checks must be verified from the PR before claiming them green.
- Supabase staging project `xuibdmkeuuildziobylk`: **no new migrations, secrets, paid provider calls, row changes, functions or deployment** as part of this consolidation.
- Existing Edge Function's Groq key intentionally blank, so real open-ended AI isn't live.
- No main merge, domain promotion or official affiliation claim.

## Next real migrations from offline v7
1. Keep long-running StudentStudyHub revision state mounted on page switches and reset it only for the proper user/explicit reset (v7 parity not yet integrated).
2. Integrate opt-in daily amaal reminder editing with the existing DeenPracticeTools five-item checklist rather than creating a duplicate score.
3. Add safely permitted eMasjid Live listing integration, not recording republishing or unsupported streaming.
4. Independently test Rida pages and verified masjid content against live official sources.
5. Plan account-bound cross-device progress persistence after RLS and parental safeguarding review.

This ledger documents known code and artifact evidence, not every unseen message from every historical chat. Preserve and append at each release.

## v156 — Separate course progress and account privacy (draft)
- Correct v155 offline aggregate count from 1 to 7 and update legacy v150, v151, v154, v155 tests to assert the *improved* experience instead of the old component layout.
- Hifz, Alimiyyah, Sanatayn, and Foundations/Naazirah/Arabic each now own independent in-memory checkbox, lesson reminder, and self-review state. Switching courses or existing React tabs does not erase another course's work.
- Add four visible accessible practice-step progress bars. They do not measure faith or educational competence and are not certified by a scholar/teacher.
- Key the private Student Study Hub **and** manually entered Salah reminder setup to the active authenticated user id (or guest) so changing account remounts the components and clears private state.
- Clear study state on document exit and BFCache pagehide via the existing privacy lifecycle. No storage, cross-device sync, provider calls, account write or new Supabase migration.
- The four per-course bars are not saved through a refresh, and are not a production delivery KPI. IP and LPR remain undefined and shown as Not measured.
- Adds 12 v156 offline tests plus existing regression suites, Node 22/24 React build and browser CI gates. Confirm tests before marking complete.

## v157 — Optional device-only course checkmark saving (draft)
- Explicit opt-in for saving **12 boolean checkmarks only** across Hifz, Alimiyyah, Sanatayn, and Foundations. Default stays OFF on fresh devices. Optional retention survives a browser refresh when previously enabled.
- Per-account UUID-scoped browser slots and separate guest slot; the existing key-based mount resets memory on account changes. This is NOT encrypted, server-backed data isolation and must not be described as secure cross-device syncing.
- Strict v1 record validation: consent flag, timestamp, exactly four course arrays of exactly three booleans, bounded length; malformed/extra/oversized records rejected without loading.
- No saving of teacher lesson references, private reflections, flashcard decisions, conversations, identity metadata, Salah times, religious text, or arbitrary strings. No network request triggered by saving.
- Clear/deactivate control attempts to remove local saved records, and explains when browser storage prevents deletion; clearing stored copies need not erase the user's current open-page work.
- BFCache page exit clears transient memory but avoids overwriting consented saved checkmarks with empty data. Opting back in after restoration works.
- Feature ledger remains original 100 + 120 clearly proposed additions; IP/LPR Not measured, seven main routes, Rida/masjid and community stay.
- Add v157 strict storage and privacy tests; preserve historic v150-v156 suites. No Supabase schema or staging function changes.
