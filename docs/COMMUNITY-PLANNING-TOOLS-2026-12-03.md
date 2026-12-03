# Community planning tools — 3 December 2026

## Family learning comparison

The Community hub contains a temporary comparison worksheet for five listed education/learning institutions. It supports six user-entered comparison categories, an explicit checked date, a copyable preview, reset, and clearing notes when either selected institution changes. It does not populate, rank or verify institution facts.

## Visitor preparation checklist

The Visitor Guide includes eight practical pre-visit checks covering official arrangements, prayer times, entrance arrangements, visitor prayer/wudu facilities, family arrangements, accessibility, travel/parking and keeping access routes clear.

The checklist is a private page-session aid. It uses component state only, exposes progress through a labelled progress element and polite status message, and provides a reset action. It does not assert that any facility or arrangement is present at Zakaria Masjid.

## Privacy and operational boundaries

- Neither tool writes to localStorage, sessionStorage, accounts or a server.
- Neither tool sends enquiries or contacts institutions.
- The user is responsible for checking current details against official sources.
- No current facilities, admissions data, timetable or volunteering opportunities are asserted by these tools.
- No deployment, merge, spending or external contact occurred.

## Verification coverage

- `scripts/smoke-family-learning-browser.mjs`: real compiled React Chromium interactions for paired note entry, live preview, checked date, copy, institution-change clearing, reset, duplicate institution guard, privacy status and unchanged browser storage. Clipboard is stubbed for deterministic local verification.
- `scripts/smoke-visitor-checklist-browser.mjs`: real compiled React Chromium interactions for all eight checks, progress, completion, reset, accessibility and unchanged browser storage.
- `scripts/smoke-v163-guided-and-visual.mjs`: source-contract checks for both tools.
- Full CI and Node 22/24 build proof must pass on the final commit. Guest browser checks do not certify live services, institutional facts, user research or production readiness.