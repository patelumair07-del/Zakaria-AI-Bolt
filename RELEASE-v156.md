# Zakaria AI v156 — preserve study progress and privacy

## Changes in React application

- Continue on the v155 draft branch; do not rewrite the standalone v1–v7 prototype line.
- Give each existing Student Study Hub course **independent session-only progress**, self-review decisions, references and checklists. Switching courses or route must not reset a different course.
- Show four independent accessible progress bars for self-ticked practice steps, not Islamic merit, academic grades or Hifz/Tajweed certification.
- Correct account-switch safety: key the Student Study Hub and manually entered Salah setup by account identity; clear study memory on document exit/BFCache.
- Repair inherited CI regressions from v155: expected offline count is 7, not 1, and old v150/v151/v154/v155 tests now assert preserved state instead of previously buggy reset and static markup.
- Preserve the entire v154 Rida community directory, independent 100+120 feature inventory, source links, daily Deen tools, IP/LPR Not measured, original seven pages and safeguards. No production migration or live model provider activation.

## Boundaries and verification

The changes are not server-synced or permanent. Returning after a page reload clears progress; the next phase requires optional, account-isolated and consent-gated persistence with proper security review. Browser notification permission does not imply working closed-app reminders.

CI must pass all offline, Vitest, TypeScript, real Node 22/24 builds, Chromium and database security suites before declaring the draft ready.
