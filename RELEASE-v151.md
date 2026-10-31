# Zakaria AI v151 — usable, private guided study sessions

## What changes

Zakaria AI's earlier v150 Student Study Hub had only one static flashcard per course and three manual checklist items. The v151 revision creates **actionable, interactive study sessions** that work even while live Groq chat is disabled.

- Four durations: **15, 30, 45, 60 minutes**.
- Computed, transparent per-task time blocks for each of the four student tracks (Hifz, Alimiyyah, Sanatayn, Qur'an and Arabic beginners).
- For Hifz, the task blocks remain **sabaq/sabqi/manzil** and the suggested allocation devotes at least half the minutes to older revision. This is illustrative, **not an official timetable or teacher-prescribed method**. Students should follow their own teacher's guidance.
- **Three manually written, teacher-aware flashcards per track** (12 total), with reveal, next/wrap, and **Practise this again** toggles. Flags are private page-session state, not graded religious performance or saved metrics.
- Course switching resets checklist, card, flags and reminder. Clear resets everything, including duration to 30 minutes. The established browser lifecycle helper also clears private session state on `pagehide` and bfcache restoration.
- The earlier chat handoff is untouched: one of three fixed study prompts opens **Study Together** chat with explicit history-sharing OFF; AI isn't called or charged until the user reviews and sends the question.
- Existing security, registered pages, account features, Urdu interface, source review, and mosque non-endorsement claims remain unchanged.

## Tests

- `npm run smoke:v151-study-sessions`: 32 deterministic checks covering all 16 combinations of track and duration, exact time totals, review cards, cycle/reset, privacy, and accessibility contracts.
- Included in `npm run verify:offline` plus the main GitHub CI workflow.
- Extended the **compiled React Chromium** browser smoke to visit the existing `#/tab/learning-goals` route and verify the default 30-minute Hifz study plan and three-card review UI actually mount. It cannot claim that all tap/keyboard interactions have been end-to-end visually audited.

## Caveats

No live backend, AI model answers, audio, upload, data persistence, student profiles, certification, prayer timetable, school enrolment or real Qur'an-recitation judgement is added. The optional reminder and self-check status are never exported or uploaded. No changes to Supabase Edge functions or Groq credentials. This remains a **draft UX improvement**, not approval to launch publicly.

The downloadable static HTML/PWA prototypes remain separate, older editions and are not changed by this React-only PR.
