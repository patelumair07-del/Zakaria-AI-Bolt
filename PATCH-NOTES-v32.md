# Zakaria AI v32 — review-driven hardening

Date: 26 October 2026

## Changes made

1. **Bounded official-event JSON-LD parsing.** The event parser now caps traversal at depth 8 and 5,000 visited nodes. The official website is external input; malformed or pathologically nested structured data must not be able to exhaust the edge function. Added a regression test for deeply nested JSON-LD.
2. **Friday-only Jumu’ah card.** The dashboard now renders the Jumu’ah time card only when the current date in `Europe/London` is Friday. The existing countdown already followed this rule; this aligns the visible grid with it.
3. **Preserved fail-closed behaviour.** No timetable or event details are fabricated when source data is missing, stale, malformed, or unavailable.

## Review notes / not silently changed

- The saved-conversation Hadith source regex in this extracted v31 source is already anchored (`^...$`). The earlier review finding may refer to another revision; do not report it as an outstanding bug without comparing the exact reviewed file.
- The standalone HTML preview is a UI prototype, not the running React application and does not exercise the live AI/safety stack. It is included separately for visual review only.
- Retry decision reuse, offline-provider messaging, timetable cache policy, safeguarding classifier configuration, Urdu parity, and production/database checks remain release-review items; they are not claimed fixed in v32.

## Validation status

- Source edits and regression test added.
- `npm ci`, typecheck, Vitest, production build, database migrations, Supabase deployment, live API checks, and browser/screen-reader testing have **not** been run in this environment because dependencies are not installed and external service credentials/deployments are unavailable here.
- Run on a network-enabled development machine: `npm ci && npm run typecheck && npm test && npm run build`. Then perform the non-production Supabase and browser checks in the release gate.
