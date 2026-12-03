# Family Learning Comparison worksheet — 3 December 2026

## Purpose

The Community page now includes a temporary worksheet for parents and carers comparing information from two education or learning institutions. It is an organisation aid, not a recommendation engine, admissions checker or source of institutional facts.

## Included choices

- Zakaria Madrasah
- Zakaria Education Centre
- Rida Boys High School
- Rida Girls High School
- Rida Early Years Nursery

## Comparison prompts

The worksheet provides paired note fields for:
- Age range and entry requirements
- Learning approach and curriculum
- Timings, attendance and term dates
- Fees, funding and additional costs
- Safeguarding, accessibility and learner support
- Location, travel and collection arrangements

The user enters information they have independently checked. Empty fields are explicitly represented as not checked / not recorded in the copied comparison. A user-selected date records when they checked the details; the app does not infer a verification date.

## Privacy and safety

- Notes remain in React component state only.
- No localStorage, sessionStorage, account, analytics, network request or server write is introduced by this tool.
- Copying is user initiated; a read-only preview remains available for manual selection if clipboard access is unavailable.
- Changing either institution clears that side's notes to prevent accidental misattribution.
- Users are warned not to enter sensitive personal information about a child.
- The worksheet does not assess institutions, rank them, confirm services or replace direct contact and official source checks.

## Verification

- scripts/smoke-v163-guided-and-visual.mjs includes six additional source-contract checks for mounting, supported institutions, comparison categories, stale-note clearing, privacy boundaries, copy/reset/status and responsive styling.
- The dependency-free runner expectation for that script is updated from 37 to 43.
- Full Vitest, TypeScript, production build, Chromium acceptance and Node 22/24 build proof are required on the resulting commit. Source-contract checks alone are not browser or usability certification.

## Operational boundary

No institution was contacted. No user research was conducted. No production deployment, merge, billing or provider change occurred. PR #42 remains draft and unmerged.