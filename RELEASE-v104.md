# Zakaria AI v104 — Seven-page content expansion

**Date:** 29 October 2026  
**Status:** Editable source update. **Not a production release or an officially endorsed Zakaria Masjid service.**

## User-requested layout

Seven, and only seven, main navigation pages: **Daily reflection**, **Your journey**, **Ask Zakaria AI**, **Explore**, **How it works**, **Community**, **Start here ↗**. Existing secondary tools remain independently navigable through Explore and the mobile menu. The forest-green header, gold Start Here action, cream geometric Zakaria AI mark and serif wordmark are retained.

## v104 functional changes

1. **Daily reflection:** private browser-memory reflection editor with selectable source-aware prompts, a 2,000-character limit, optional explicit clipboard copy, a clear button, and no storage/network transmission. Drafts disappear when the page unmounts. Browser clipboard copies may persist on the user's device.
2. **Your journey:** a seven-item optional study rhythm, links to appropriate tool screens, reset, and in-session progress; account changes reset this learning state. It does not measure religious merit and is not uploaded or persisted.
3. **Ask Zakaria AI:** selectable Qur'an, hadith, salah and dua question starters that fill the chat editor **without automatically sending**. Previous chat-history consent defaults remain unchanged.
4. **Explore:** four curated content collections covering Qur'an/hadith, learning, salah/daily practice and community. Searchable existing feature directory and learning pathways remain below.
5. **How it works:** interactive source-confidence self-check. It never authenticates narrations or claims, even after all boxes are ticked, and provides routes to the source checker and qualified scholar preparation tools.
6. **Community:** pre-visit verification reminder and practical routes to prayer information and visitor guidance. No fabricated current timetables or announcements.
7. **Start here:** now five beginner paths, including personal learning and scholar-question preparation.

## Verification

- Offline verifier: **262/262 suites, 105,004,960/105,004,960 assertions** passed in this environment. The total includes large pre-existing repeated synthetic matrices; it is **not** 105 million independent security audits.
- Focused new-feature checks: **76/76 passed** (source integration checks + pure helper behavior).
- Previous exact seven-main-page checks: **69/69 passed** after adapting the Explore expected markup to its new featured content.
- TypeScript/TSX syntax-only transpilation: **148 files passed**. New source planning logic passed isolated **strict** TypeScript semantic check with system TypeScript.
- Heuristic secrets scan: passed. Release-configuration checks: **18/18 passed**.
- **Not verified:** full dependency-backed TypeScript check, Vitest, compiled React/Vite build, compiled browser interactions, live Supabase/PostgreSQL database/RLS, Groq, mosque-source integration, or private HTTPS staging. `npm ci --offline` failed at missing cached `yallist-3.1.1.tgz`; an online attempt stalled and left only partial `node_modules`, which was excluded from the release. `npm run build` failed on missing type definitions; this is **not** a successful build.

## Suggested release checklist

1. In a network-connected Node 22+ environment, run `npm ci` followed by `npm run typecheck`, `npm run test`, `npm run build` and `npm run verify:dist`.
2. In a real browser check all seven primary tabs, the Explore deep links, the reflection editor's unmount cleanup, keyboard/mobile navigation, and that the question builder does not send a request until Send is pressed.
3. Apply reviewed Supabase migrations in a **disposable** private environment, verify RLS, authentication and database quota atomicity with separate test accounts, then run full staging checks.
4. Verify externally sourced Qur'an/hadith content and any local-mosque data with qualified reviewers; obtain written brand/official-site permissions before representing it as officially endorsed.
5. Review privacy policy, child safeguarding, account-data retention, authentication, rate limiting and cost monitoring before inviting real users.

## Planning estimates

- Implementation progress (IP): **96.5%** (up from v103 **96.0%**; subjective development estimate).
- Production launch readiness (PLR): **55.5%**, unchanged because the production build and real external integrations remain unverified.

This source should **not** be publicly launched as a trusted Islamic or mosque service yet.
