# RC97 release-readiness checkpoint

## Scope

RC97 is an isolated release-readiness branch based on the exact RC96 candidate commit `2e9657cbbe41f6647064212736a1e0e6da1cd3f0`. It is not a production release and does not grant launch approval.

## Changes in this checkpoint

- Removed three duplicated, unreachable route branches for `/revision`, `/progress` and `/roadmap`. The first valid route handlers remain unchanged.
- Added a Node regression suite for the existing RC60 release-gate evaluator. It covers missing, passed, failed, pending and stale evidence; malformed candidates; duplicate/unknown gates; unsafe evidence fields; and the rule that a complete checklist never grants production approval.
- Added a source regression assertion that each of the three route handlers appears exactly once.

## Verification performed

- Chromebook Node test run: 13/13 tests passed against the exact RC96 source snapshot and proposed route cleanup.
- The complete application build, TypeScript check, full Vitest suite and live browser acceptance were not run in this checkpoint. The Chromebook reported less than 500 MB available RAM, so the workbench's low-memory guard was respected.
- No Supabase migration or Edge Function was applied/deployed. No provider was enabled. No secrets, billing, hosting configuration, production deployment, merge or public release were changed.

## Release blockers still open

1. Full exact-candidate install/build/typecheck and complete regression suite on a sufficiently resourced runner.
2. Full browser acceptance across desktop and mobile, including keyboard and screen-reader checks.
3. Real disposable two-account Supabase Auth/RLS isolation, sign-out and session-expiry acceptance.
4. Protected staging deployment of the exact candidate, monitoring and rollback rehearsal.
5. Original RC31 route, feature and storage parity evidence; current native-parity registry remains empty.
6. Qualified scholarly/editorial review and authorised review of source-grounding content.
7. Explicit permission for any Zakaria Masjid-branded official data, timetable or publishing integration.
8. Institutional/owner release approval.

A passing automated checklist is evidence for review only. It is not proof of institutional approval or permission to launch.
