# Zakaria AI v56 — community notice usability

## Changes
- Added a manual refresh control for the live community notice feed.
- Added category filtering for Janazah, traffic, parking and community notices.
- Added a last-checked timestamp and publication/start/expiry timestamps on notice cards.
- Added accessible status copy for filtered empty results and temporary feed failure.
- Added request sequencing and abort checks so a cancelled or stale request cannot overwrite the current state.
- Added mobile-friendly controls with visible keyboard focus styles and 44px minimum control height.
- Expanded the community-alert source-contract smoke suite from 12 to 19 checks; total dependency-free suite now 5,939 checks across 47 suites.

## Safety boundaries
- The feed still shows only validated, currently published records returned by the configured Supabase endpoint.
- No cached, invented, or client-created announcements are shown when the feed fails.
- Manual refresh does not imply push notifications; it fetches the live feed when the user asks.

## Verification limits
- Offline suite, source syntax scan, provider-response smoke and heuristic credential scan passed.
- Full type-check, Vitest, production build and live Supabase/PostgreSQL tests remain blocked/unrun because dependency entrypoints are missing and PostgreSQL tooling is unavailable in this workspace.
