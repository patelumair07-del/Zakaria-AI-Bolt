# Zakaria AI — v72 progress and release scorecard

Date: 27 October 2026. Target: **100% implementation and 100% independently evidenced production readiness**.

These are planning estimates—not release certification or the percentage of automated assertions passed.

| Metric | v71 | v72 | Target |
|---|---:|---:|---:|
| Implementation estimate (mean of ten workstreams) | 75.4% | **76.1%** | 100% |
| Production launch readiness | 49.0% | **49.0%** | 100% |
| Dependency-free assertions | 10,001,478 | **10,001,500** | Maintain regression coverage |
| Dependency-free suites | 75 | **76** | All pass |

## Implementation score (equal weights)

| Workstream | v71 | v72 | Reason |
|---|---:|---:|---|
| Core chat/interface | 88 | 88 | No new real-browser chat proof |
| Deen-only safety | 79 | 79 | Independent review still needed |
| Source provenance | 86 | 87 | Timetable timestamps must be ordered; cache tied to exact configured endpoint |
| Verified local Zakaria knowledge | 44 | 47 | Legacy cache rejected; cross-feed cache reuse blocked; label clearly says not mosque-certified |
| Accounts/data controls | 69 | 71 | Explicit bounded streaming JSON across profile, saved chats, reviewer actions and public alerts |
| Deen practice tools | 93 | 93 | Unchanged |
| Accessibility/privacy/responsive UX | 80 | 81 | Clearer cached-snapshot and feed-origin disclosures |
| Automated verification | 98 | 98 | 76 offline suites and focused TS pass; full build still blocked |
| Deployment/live integrations | 22 | 22 | Staging, real network, database and browser remain unverified |
| Review/governance | 95 | 95 | Unchanged, external approval pending |
| **Mean** | **75.4** | **76.1** | **100** |

## Production score: unchanged at 49%

| Gate | Max | Verified |
|---|---:|---:|
| Source/security work with offline tests | 30 | 29 |
| Dependency-free checks, syntax and heuristic credential scan | 20 | 20 |
| Locked dependency install + full Vitest/typecheck/Vite build | 15 | 0 |
| Actual PostgreSQL/Supabase/provider staging tests | 20 | 0 |
| Compiled browser accessibility, official data and independent religious/mosque review | 15 | 0 |
| **Total** | **100** | **49** |

## v72 changes

1. New `readPublicRestJson()` wraps the existing streaming byte-limited parser. Individual caps: account/profile/deletion 32–64 KiB; community alerts 64 KiB; saved conversations 6 MiB; reviewer queue 8 MiB. Redirect, cookie and timeout protections remain active for REST requests. A malicious or broken response now fails before an unbounded `Response.json()` operation.
2. The timetable cache is upgraded to a versioned v2 snapshot. A cached payload is only eligible when its endpoint **exactly equals** the configured HTTPS feed, the snapshot and data are fresh, and its UK service date is today. Old unbound v1 entries are ignored. A missing or insecure endpoint cannot unlock old cached times.
3. The timetable validator now rejects metadata claiming verification after fetch time. Inverted timestamps are not proof of authenticity, but they are a useful invariant.
4. UI labels now explicitly say that metadata-format validation and a configured HTTPS feed **do not establish official mosque endorsement or religious accuracy**. Cached times are described as offline snapshots, not verified official prayer times.
5. Added streaming/body-limit adversarial checks and cache origin/freshness checks; changed an obsolete alerts Vitest mock to a real `Response` test double.

## Evidence and limitations

- **Passed:** 10,001,500/10,001,500 dependency-free assertions in 76 suites; selected changed TypeScript modules via focused `tsc`; TS/TSX syntax scanner; heuristic secret-pattern scanner.
- **Blocked/unverified:** full `npm ci`/React/Vite/Vitest build (required npm packages absent), actual browser workflows, execution of migrations in PostgreSQL, live Supabase Auth and RLS, real AI provider configuration, fresh approved mosque timetable/announcements, religious/community reviewers.
- The 10 million count primarily contains **repeated, generated numeric and URL cases**, not 10 million independent questions or verified Qur'an/hadith sources.
- Browser local storage may be edited by anyone with access to that browser profile. A cached timetable **cannot be authenticated cryptographically**. For critical prayer scheduling, confirm directly with the mosque. The configured feed itself remains an administrative trust decision requiring approval.
- This is not a safe production launch or an official mosque tool. Do not publish or invite real users until the missing gates pass.
