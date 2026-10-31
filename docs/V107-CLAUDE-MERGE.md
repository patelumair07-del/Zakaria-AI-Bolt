# v107: ChatGPT's v106 + Claude's safeguarding port

ChatGPT's v106 (account deletion + origin security) was forked from v105 and did not include the
safeguarding fallback and topic-gate fixes. On reviewer-written messages it handled 27/40 known and 6/25 unseen
disclosures and refused "Who defeated Jalut?". This release applies those fixes on top of v106 unchanged otherwise.

Added: `_shared/safeguarding-triage.ts`; topic-scope, edge function and client hook updates;
`scripts/smoke-v107-safeguarding-triage.mjs` (136 assertions) and `scripts/safeguarding-testset.json`.
Result on the same messages: 40/40 known, 25/25 holdout (now used for tuning), 20/20 ordinary questions answered.

Offline verification: all suites pass except `smoke-v88-mocked-edge-routing`, which also fails on unmodified
v105 and v106 in the build sandbox (TypeScript diagnostic), so it is not caused by this change.
Real `npm ci`, typecheck, Vitest and build were NOT run (no registry access).

Account deletion function (ChatGPT, unchanged): verifies the caller's JWT and deletes only that user.
Suggested hardening before launch: require a recent re-login or typed confirmation, and add rate limiting.
Keep one code line only: send the latest zip back to Claude after each round to avoid forks.
