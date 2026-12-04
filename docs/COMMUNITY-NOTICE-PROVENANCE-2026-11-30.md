# Community notice provenance and source coverage audit — 30 November 2026

## Change made on the recovery branch

The public Community Updates feed previously selected and rendered notice text and dates but omitted three moderation fields already required/stored by the database:

- `source_label`
- `source_url`
- `source_verified_at`

The feed now requests, validates and returns those fields. The UI displays the recorded source label, links to the source only when it is a valid HTTPS URL without embedded credentials, and shows when the source check was recorded.

The page copy explicitly says that recorded source details do **not** independently prove that a notice is true or official. Links open with `rel="noopener noreferrer"`. Missing or malformed provenance causes the row to be rejected rather than rendered as if it had been checked.

## Verification performed

- `node scripts/smoke-community-alerts.mjs`: **21/21 assertions passed** against the changed files and their migration, public REST, app mounting and style dependencies.
- Added Vitest cases for requested provenance fields, rejection of an unsafe `javascript:` URL, and rejection of missing source-check metadata.
- The PR #42 GitHub Actions run started, but all application, PostgreSQL and browser jobs failed before any step ran: runner ID was 0 and every job reported zero steps. The separate Node 22/24 React build jobs had the same runner-allocation failure. This is infrastructure failure, not a code test result.
- Full Vitest, TypeScript, production build and Chromium suite therefore remain **unverified**. No claim is made that those pass.
- Live Supabase/RLS data and actual published community notices were not accessed.

## Source coverage audit of the PR #20 candidate

The candidate's shared `VERIFIED_ZAKARIA_KNOWLEDGE` array contains **39 records**:
- Zakaria: 12
- Community: 7
- Rida: 4
- Tabligh: 16

The source records declare review dates of **22 October 2026** and **24 October 2026**. They are historical review metadata, not evidence of a current November 2026 recheck or institutional endorsement.

The separate general Islamic, Qur'an, Hadith and Worship knowledge module files currently export empty arrays. Exact Qur'an and Hadith reference lookups are implemented separately; the seven-entry Daily Reflection collection contains linked paraphrases, not verbatim translations or a broad scholarly corpus.

This means the app has a useful source-linked Zakaria/Rida/community and Tabligh base, but it should not be marketed as having a complete verified Islamic knowledge library. Expanding that corpus requires primary-source checks, clear provenance, qualified review where appropriate, and a documented review date. Do not mark content approved merely because it has been drafted or cited.

## Safety and deployment boundary

- Changes are on `recovery/product-baseline-audit-20261130`, not the original PR #20 branch.
- PR #20 remains unchanged and unmerged.
- No production database, Netlify site, provider secret, billing setting, live feed, or public deployment was changed.
- No outreach or mosque contact was performed.
