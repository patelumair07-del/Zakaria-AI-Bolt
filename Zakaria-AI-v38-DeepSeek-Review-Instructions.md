# Zakaria AI v38 — independent review

Please inspect BOTH deliverables separately:
1. Open and inspect the complete source ZIP. If possible, install dependencies, run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`; report exact commands and outcomes.
2. Open `Zakaria-AI-Website-Preview-v38.html` separately and test the static preview. It is a carried-forward preview, not a live React build, and does not demonstrate the new clipboard fallback.

## v38 change to inspect
In `src/components/ChatSection.tsx`, answer review now retains generated report text in transient component state and exposes a labelled, read-only textarea if clipboard writing fails. Previously the error message promised manual copying “if shown” but did not show the report. CSS focus treatment and smoke assertions were added.

## Required review format
- Findings ordered by severity, with file and line references.
- Reproducible steps and expected/actual results.
- Separate source inspection from tests actually run.
- Do not claim browser, screen-reader, typecheck, database or production-build verification unless performed.
- Suggest exact file-by-file edits; do not silently overwrite project files.
- Check that the Islam/Deen-only scope, citation provenance, local-information verification, safeguarding boundaries and privacy claims remain intact.
- Confirm that reports are not sent or stored automatically and that manual sharing warns users to remove sensitive information.

## Release status
Not production-ready. Full dependency-backed tests/build, database migration tests, staging Supabase checks, browser/mobile/accessibility testing and appropriate human sign-offs remain release gates. No official Zakaria Masjid endorsement is implied.
