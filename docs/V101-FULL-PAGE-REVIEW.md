# v101 page-by-page review checklist

**Navigation:** all 24 pages in Home directory, 7 direct header links, grouped feature tabs, `#/tab/...` deep links, legacy hashes, mobile horizontal scrolling, Back/Forward, and keyboard navigation. Confirm an active page is labelled and that old chat does not leak across accounts.

**New pages:**
- Start Here: three paths navigate into actual dedicated pages; no unverified local times are displayed.
- My Journey: manually check/uncheck all six steps, verify saved-note and question counters, switch tabs and return; confirm refresh resets checklist and no network call is made to save it.
- Qur’an References: test `1:1`, `2:255`, `114:6`, invalid `2:287`, invalid `114:7`, nonnumeric/malicious input, source website opens safely; do not mistake number validation for source authentication.
- Hadith Study Guide: check five steps, clear them, open Source Checker and scholar question preparation; no invented hadith text.
- How It Works: read all five steps for accurate wording that distinguishes intent from verified deployment.
- Help & Privacy: expand all six FAQs; ensure the actual app's notices and privacy behaviour are consistent.
- Home: search for `Qur’an`, `prayer`, `privacy`, test no results and reset, confirm nothing is transmitted.
- Related pages: verify selected suggestions navigate, without resetting login, notes, or chat privacy choice.

**Existing pages:** repeat previous manual QA for chat, source citation warnings, Quran/Hadith sources, event/timetable freshness, private notes and saved chats, accessible inputs and mobile form layout, Urdu interface, settings, and safeguarding fallbacks.

**Security and release:** The current offline-only test results do not verify runtime React behaviour. Build with restored dependencies and test with a real browser and private staging project. Make sure no unverified or stale timetable is shown as official. Require independent scholar and safeguarding reviewer approval.
