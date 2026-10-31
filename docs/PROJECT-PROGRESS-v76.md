# Zakaria AI v76 — progress and validation

Date: 28 October 2026. Based on the complete v75 source ZIP.

## Scores (planning estimates, not audited percentages)

| Dimension | v75 | v76 | Target |
| --- | ---: | ---: | ---: |
| Source implementation | 78.0% | **79.0%** | 100% |
| Production launch readiness | 49.0% | **49.0%** | 100% |
| Dependency-free test assertions | 10,001,621 / 10,001,621 (81 suites) | **10,001,682 / 10,001,682 (83 suites)** | Maintain correctness |

Implementation estimate increased by 1.0 percentage point for the browser/Edge source-provenance contract, project-bound endpoint configuration, cache invalidation and real local HTTP integration tests. It is a judgment-based roadmap estimate, **not** a measured test-coverage percentage. Readiness has not increased because no React production build, staging deployment, live Supabase connection, real current-date mosque timetable, or scholar/community approval has passed.

## v76 changes

- Added `sourceUrl`, `evidenceKind: parsed-public-website-table`, and `mosqueApproval: not-confirmed` to the read-only Edge timetable response. These record structural public-site evidence, **not** proof of endorsement.
- Added `validatePublicZakariaFeed()` to reject wrong/missing source URLs, arbitrary claims of mosque approval, invalid source metadata, stale checks, future/invalid dates, invalid daily times and other malformed responses.
- Live dashboard source labels are now generated locally from an exact allowlisted source URL instead of trusting a feed-provided claim.
- Added `resolvePublicTimetableEndpoint()` so the dashboard only contacts the configured Supabase project's own `/functions/v1/zakaria-timetable`; an override pointing outside that exact endpoint results in no times displayed.
- Requires JSON Content-Type from the timetable API, `no-store` fetches and existing redirect/cookie/timeout precautions.
- Invalidate old v2 local snapshots, use v3 endpoint-bound snapshots, and reject oversized, wrong-day, stale or forged-provenance caches.
- UI now displays a source-page link only after the strict provenance validator has accepted the exact URL.
- Added 45 source-contract checks and 16 actual loopback HTTP request/response checks. The old 39 endpoint checks and 25 sync checks still pass.

## Verification details

**Passed:**
- `ZAKARIA_VERIFY_JOBS=6 node scripts/verify-offline.mjs`: 10,001,682 / 10,001,682 assertions across 83 suites.
- `node scripts/syntax-scan.mjs`: 107 TypeScript/TSX files passed syntax-only scanning.
- `node scripts/scan-handoff-secrets.mjs`: no high-confidence secret patterns reported (heuristic, not a security guarantee).
- Isolated strict global TypeScript compilation of changed timetable, dashboard engine, Edge code and dependencies with a Deno.serve ambient stub.
- Real local HTTP transport test for Edge request handling; **not** an external service or Supabase deployment.
- Package CRC/integrity check.

**Blocked/unverified:**
- `npm ci --offline --ignore-scripts --no-audit --no-fund`: `ENOTCACHED`, missing `yallist-3.1.1.tgz`. Therefore full project `tsc -b`, Vite build, Vitest and compiled-React browser tests remain unverified.
- No real Supabase/PostgreSQL migration testing, environment secrets or reviewer-role verification against an actual project.
- No successful live mosque website retrieval/validation for the current London date in this round.
- Independent mosque ownership/authority and Islamic scholarly/safeguarding review have not happened.

## Trust boundary

A structurally valid public website and a source URL are **not proof that the mosque endorses this prototype**, nor do they guarantee prayer-time accuracy. A compromised *configured Supabase server* could still fabricate a payload. Therefore real world verification, owner approval and independent review remain compulsory gates before public launch.

## Immediate next work when tools permit

1. Network-enabled `npm ci`; run `npm run build`, `npm test`, compiled Chromium browser tests.
2. Deploy all migrations and Edge functions to **staging** and run role/permission and request-limit integration tests.
3. Validate live source date, layout and legal/ownership permission; confirm precise timetable and separate Jumu'ah sources.
4. Complete Arabic/Urdu accessibility checks and supervised faith/safeguarding review; only then review launch readiness.
