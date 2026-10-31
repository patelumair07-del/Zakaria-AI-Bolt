# v58 — Review history pagination

- The signed-in report history and authorised reviewer queue now offer **Load older reports** when the first 50 rows are returned.
- New pages are requested in groups of 50 with a bounded, non-negative offset. Stable created-at and ID ordering avoids ambiguous timestamps.
- Previous entries are preserved, and returned rows are deduplicated by proposal ID.
- Loading indicators disable duplicate page requests. A manual refresh resets the queue to the newest page.
- No review action edits, publishes or deploys an answer.

## Checks
- Offline verification: 5,945/5,945 assertions in 47 suites.
- Review workflow smoke: 54/54 checks, including source-contract paging assertions.
- TypeScript syntax transpilation: 92 files without syntax diagnostics.
- Provider response smoke: 20/20.
- Credential-pattern scan: passed with heuristic limitations.
- Not verified: full semantic typecheck/build, live database/RLS migrations, authenticated browser workflow or mobile usability.
