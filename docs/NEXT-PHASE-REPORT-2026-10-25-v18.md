# Zakaria AI — next-phase implementation report (v18)

Date: 25 October 2026

## What was implemented

- Added per-answer `Helpful` and `Needs review` controls to assistant replies.
- Feedback is held only in the mounted React component state. It is not sent to a server, analytics service, or persistent browser storage. The UI says this explicitly.
- Added accessible pressed-state semantics, visible focus styles, and a user-facing status message.
- Added `scripts/smoke-answer-feedback.mjs` and registered it in the offline suite.
- Kept official-source failures fail-closed: no unverified prayer times or events are presented as confirmed.

## Verification results

- Dependency-free checks: **818/818 assertions across 32 suites passed**.
- TypeScript/TSX syntax scan: **87 files, zero syntax diagnostics**.
- Heuristic secret scan: passed. This cannot guarantee that every credential or personal datum is absent.
- Official live-source check: **BLOCKED / UNVERIFIED**. The environment could not retrieve the official homepage or events page; no current prayer times or events should be treated as verified from this run.
- `npm ci`: timed out in this environment. `vitest`, `tsc`, and `vite` executables are not installed, so semantic typecheck, full Vitest, and production build are **NOT RUN**.
- PostgreSQL and Docker executables are unavailable here, so database migrations were **NOT EXECUTED**. Do not point a migration test at production.
- Chromium exists, but the app's dependencies and built bundle are unavailable; real app browser flows were **NOT RUN**.
- Independent safeguarding holdout review is **WAITING FOR A NAMED, AUTHORISED SAFEGUARDING REVIEWER**. Do not enable the secondary classifier or claim human monitoring until the authorised reviewer signs off.

## Five outstanding gates — status

1. **Install dependencies and run full quality gates:** attempted `npm ci`; timed out. Needs a network-enabled development machine. After install, run `npm run typecheck`, `npm test`, `npm run build`, plus the dependency-free checks, and retain logs/exit codes.
2. **Database migration verification:** blocked because PostgreSQL/Docker are unavailable. Run only against a disposable local database or isolated staging project; verify RLS and deletion cascades.
3. **Browser flows:** blocked until dependencies/build are available. Then test Islamic-only topic scope, citations, sign-in/session isolation, account deletion/recovery, keyboard navigation, small-screen layout, and offline fallback.
4. **Independent safeguarding review:** requires a named authorised Zakaria safeguarding lead to privately run a holdout set and review escalation language. Do not share real people's case details with the model or in test logs.
5. **Live official timetable/events:** attempted; network retrieval failed. Keep the UI in unavailable state and direct users to the official site. Never fill in guessed times, announcements, or event details.

## Additional feature candidates considered (22)

These are proposals, not claims that they already exist. Prioritise trust, privacy, and verified sources before novelty.

### High priority — after the release gates
1. **English/Urdu language toggle** with reviewed religious terminology and no machine-translated mosque announcements presented as official.
2. **Arabic script + transliteration + pronunciation aid** for selected duas and short surahs, with reviewed text and audio provenance.
3. **Source comparison view** that explains when translations, hadith numbering, or scholarly interpretations differ without declaring one universally authoritative.
4. **Content review queue** where an authorised reviewer can suggest edits, compare before/after text, approve, reject, and leave a reason.
5. **Version history and rollback** for approved mosque knowledge records, including editor, timestamp, source, and change summary.
6. **Source freshness badges**: verified recently, stale, or currently unavailable; badge must come from actual verification metadata.
7. **Correction report workflow** with category, optional explanation, privacy notice, abuse controls, and a real authorised review destination before launch.
8. **Citation quality panel** showing source title, exact reference, retrieval date, what the source verifies, and what it does not verify.

### Learning features
9. **Short structured lesson tracks** (wudu, salah basics, Qur'an reading, seerah, adab) with scholar-reviewed lesson plans.
10. **Private revision flashcards** for vocabulary, key concepts, and user-selected lessons.
11. **Knowledge-check quizzes** that explain answers and distinguish educational questions from personal fatwas.
12. **Personal learning plan** with optional weekly goals and an easy reset/delete control.
13. **New Muslim / returning-to-practice pathway** using gentle, non-judgemental language and no assumption about a user's background.
14. **Kids' guardian mode** with age-appropriate answers, guardian-controlled settings, and stricter external-link handling.
15. **Accessibility reading modes** for dyslexia-friendly spacing, adjustable line height, and reduced visual clutter.
16. **Downloadable reviewed lesson packs** for offline reading, with version/date labels and a warning when content may be outdated.

### Community features — only with approval and verified data
17. **Opt-in event reminders** sourced from an official, verified feed; no reminder should be fabricated if the feed fails.
18. **Hijri calendar display** with a clearly identified local moon-sighting/admin override and a visible disagreement/uncertainty note where relevant.
19. **Ramadan learning planner** with educational checklists and local dates only when verified; no personalised medical advice.
20. **Masjid access and facilities directory** (step-free access, toilets, wudu, family arrangements, parking) only after authorised confirmation of each item.
21. **Community education directory** for Rida Boys, Rida Girls, nursery, madrasah and adult education, linking to official admissions/contact pages and never promising places.
22. **Approved scholar referral directory** with verified contact routes, scope descriptions, and opening/status data only where maintained by the responsible organisation.

## Release principle

Keep the Islamic/Deen-only scope guard, local-first privacy posture, verified-source separation, and personal-fatwa escalation as hard constraints. Do not launch a feature that creates a new expectation of live monitoring, official endorsement, human safeguarding coverage, or current mosque information without a real owner and tested integration.
