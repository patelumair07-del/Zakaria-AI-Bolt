# RC97 release-readiness checkpoint

## Scope

RC97 is an isolated release-readiness branch based on the exact RC96 candidate commit `2e9657cbbe41f6647064212736a1e0e6da1cd3f0`. It is not a production release and does not grant launch approval.

## Changes in this checkpoint

- Removed three duplicated, unreachable route branches for `/revision`, `/progress` and `/roadmap`. The first valid route handlers remain unchanged.
- Added a Node regression suite for the existing RC60 release-gate evaluator. It covers missing, passed, failed, pending and stale evidence; malformed candidates; duplicate/unknown gates; unsafe evidence fields; and the rule that a complete checklist never grants production approval.
- Added route registry checks for all 24 canonical RC31 IDs, unique IDs, explicit preview destinations and primary header navigation consistency.
- Added compatibility assertions for the legacy URL aliases (`/ask`, `/backup`, `/daily-reflection`, `/community`).
- Added static safety assertions for the RC31 fallback: exact archive size/hash gate, Web Crypto availability, refusal to execute on a signature mismatch, and an iframe sandbox that does not grant `allow-same-origin`.

## Verification performed

- Earlier Chromebook Node run on the initial RC97 regression suite: 13/13 tests passed.
- Earlier combined local verification: 15/15 existing regression tests passed, 23/23 source fingerprints matched, 11 chat security/source checks passed and 8/8 synthetic isolation tests passed.
- The current expanded RC97 script contains 17 tests. Its two newest compatibility/fallback assertions and the additional route-registry checks have **not** been executed yet.
- The Chromebook remote agent is currently offline, so no fresh run was possible. No GitHub Actions workflow run or status check was returned for the latest commit.
- The complete application build, TypeScript check, full Vitest suite and live browser acceptance remain unrun on the latest candidate. The Chromebook previously reported less than 500 MB available RAM, so the workbench's low-memory guard was respected.

## Release blockers still open

1. Run the complete exact-candidate install/build/typecheck and full regression suite on a sufficiently resourced runner.
2. Complete browser acceptance across desktop and mobile, including keyboard and screen-reader checks.
3. Complete real disposable two-account Supabase Auth/RLS isolation, sign-out and session-expiry acceptance.
4. Deploy the exact candidate to protected staging, then rehearse monitoring and rollback.
5. Complete original RC31 route, feature and storage parity evidence; the native-parity registry remains empty. URL mapping is not feature parity.
6. Complete qualified scholarly/editorial review and authorised review of source-grounding content.
7. Obtain explicit permission for any Zakaria Masjid-branded official data, timetable or publishing integration.
8. Obtain institutional/owner release approval.

A passing automated checklist is evidence for review only. It is not proof of institutional approval or permission to launch. No merge, production deployment, live database change, provider activation, secret or billing change was performed.
