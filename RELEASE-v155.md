# Zakaria AI v155 — student session reliability and course progress

**Canonical line**: React/Bolt v155 on top of the v154 draft PR (the standalone HTML v1–v7 remain separate reference artifacts). Preserve the original 100 and expanded 120 requirement inventories, seven main pages, verified community directory, daily practice, Islamic-only chat scope, and unmeasured IP/LPR project indicators.

## Fixed now
1. Student Study Hub remains mounted in a hidden `full-page-tab` when navigating to Chat, Home, Community, About, Account or any other existing route. The previous implementation unmounted `StudentStudyHub` and lost session state.
2. Hifz, Alimiyyah, Sanatayn and Qur'an/Arabic beginners now have **independent React-memory records** for checklist items, private 90-character lesson reminder, flashcard index and confidence decisions.
3. Switching between these courses or reselecting one preserves each course's own state. The **Clear this session** button resets only the selected course.
4. The Student Study Hub renders **four accessible course checklist progress bars**. These are self-reported study activity counts, *not* religious worth, memorisation accuracy or grades.
5. State is deliberately **session-only**: closing/refreshing clears it. The parent study section has `key={authSession?.user.id ?? "guest"}`, meaning any account identity change remounts and clears private work to prevent cross-account disclosure. No student-specific data is sent to Groq or Supabase by this change.
6. The existing general Islamic chat, source checking, Original Vision 100 + Extended 120, IP and LPR unmeasured project bars, Zakaria/Rida community sources, and optional manual Salah reminders all remain.

## Safeguards and verification
- New pure `session-progress.ts` immutable helpers and 8 Vitest tests.
- Added `smoke-v155-student-session.mjs` with 24 source/scope checks.
- Updated old v150/v151 tests in place without deleting them: outdated expectations requiring data loss were corrected; their total case counts remain 38 and 47.
- Expanded real **compiled React Chromium** smoke to insist on four rendered study progress meters, alongside original seven-page and chat checks.
- TypeScript, browser, Vitest, full offline and PostgreSQL CI status must be checked before declaring complete.
- **No** database migration, deploy, live AI provider activation, paid model call or reduction in source and child-safety boundaries.

## Still planned, not implied complete
- Explicit opt-in long-term progress saving with account-owned RLS; cross-device support is **not** shipped.
- Daily five-amaal user-configurable reminders linked to existing practice checklist rather than duplicate tracking.
- Officially permitted eMasjid live playback/recording integration.
- Fresh, verified local mosque announcements and current Salah/jamaat times.
- Clear definitions and measurement methods for IP, LPR/PLR.

All future versions should append, not replace, `PROJECT_HISTORY_UNIFIED.md`, `PROJECT_VISION_100.json`, and `PROJECT_VISION_220.json`. Never claim an unseen historical chat was recovered if it was not accessible.
