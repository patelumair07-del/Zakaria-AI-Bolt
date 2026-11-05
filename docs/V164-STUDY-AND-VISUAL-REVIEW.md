# Zakaria AI v164 — student focus and visual review

## Visual audit

Looked at actual browser screenshots of the React website at desktop and mobile sizes: Home, Start Here and Community. The consistent forest-green/cream visual system is retained.

**Observed:** On narrow mobile screens the Start Here page showed both a page masthead and a second prominent "Choose your starting point" banner before the new guided controls, creating unnecessary scrolling. The Community page also has a long mobile introductory area. This is a usability finding, **not a complete manual accessibility audit**.

**Adaptation:** Start Here still offers every original direct path, but its six route cards are now behind a keyboard-accessible native "Browse all starting paths" disclosure. The interactive GuidedStart remains visible. The existing Share Demo section and independent-service disclaimers remain in place.

## Additional real student feature

Added **Quiet study focus** to StudentStudyHub, independent of the four course checklists:

- 5, 10 or 15 minute optional focus periods.
- Start, pause, resume and reset controls.
- A visible `MM:SS` countdown and accessible progressbar.
- Automatically pauses when the browser tab is hidden **or** when the user navigates away from the Study Hub (which intentionally remains mounted across pages).
- In-memory only. No streaks, badges, assessment, grades, storage, notifications, network traffic or tracking. Timer work is not used to measure religious merit.
- Resets with account remount, and remaining time is derived from actual elapsed time to minimise interval drift.

## Verification

`src/features/student/focus-timer.test.ts` covers clock maths, duration choices, zero bounds and display. `scripts/smoke-v164-focus-and-visual.mjs` guards component wiring, privacy and accessible source behaviour; its count is registered in the offline CI runner.

**Release:** Verify current-commit real Vitest, semantic TypeScript and Vite build plus compiled React Chromium checks in GitHub Actions before treating this latest revision as passing. These checks do not replace live HTTPS deployment, real auth isolation, qualified Islamic review, mosque content review or safeguarding approval.

**Public site:** No deployment and no GitHub merge. All changes stay in draft PR #20, targeting the separate v157 branch. Internal developer IP/LPR metrics remain off public pages.
