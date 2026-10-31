# Zakaria AI — v71 progress scorecard (27 October 2026)

**Final goals:** 100% implementation and 100% PROVEN production launch readiness. The values below are estimates, not an independent certification or a percentage of automated tests passing.

| Metric | v70 | v71 | Final target |
|---|---:|---:|---:|
| Implementation estimate | 73.0% | **75.4%** | 100% |
| Production launch readiness | 49.0% | **49.0%** | 100% |
| Dependency-free assertions | 10,001,234 | **10,001,478** | Maintain/regress |
| Dependency-free suites | 61 | **75** | All pass |

## Implementation workstream estimates (equal weight, 10 streams)

| Workstream | v70 | v71 | Main reason |
|---|---:|---:|---|
| Core chat/interface | 87 | **88** | Better cancellation, provider request guardrails and Urdu answer-mode controls; no production chat proof |
| Deen-only safety | 76 | **79** | Fixed source-unavailable responses reduce invented local time/events risk; independent review still needed |
| Source provenance | 83 | **86** | Date/clock parser hardening, bounded Groq responses; no current official source confirmation |
| Verified local Zakaria knowledge | 42 | **44** | More robust local parser and conservative unverified fallback; live fetch still outstanding |
| Accounts/data controls | 61 | **69** | Cross-account session separation, safer REST/provider traffic, saved quota SQL, client child-signup stop |
| Deen practice tools | 93 | 93 | No new curriculum/religious validation |
| Accessibility/privacy/responsive UX | 75 | **80** | Notebook per-account isolation, Urdu answer mode, private JSON export, cross-tab signout |
| Automated verification | 97 | **98** | New targeted tests and strict isolated TypeScript check; full build still blocked |
| Deployment/live integrations | 22 | 22 | Dependency installation, database and live checks still blocked |
| Review/governance | 94 | **95** | Under-13 client restriction; server policy still unconfigured |
| **Mean** | **73.0** | **75.4** | **100** |

## Why production readiness stays at 49%

| Gate | Maximum points | Points awarded | Evidence |
|---|---:|---:|---|
| Source features/security | 30 | 29 | Source and focused checks only |
| Dependency-free checks and syntax/heuristic credential scans | 20 | 20 | Executed locally, 75/75 suites |
| Locked `npm ci`, full Vitest/typecheck, Vite build | 15 | 0 | Required dependencies unavailable; build fails |
| Staging PostgreSQL/Supabase/provider integration | 20 | 0 | No disposable database, credentials or deployed services tested |
| Real compiled browser/accessibility and independent mosque/religious review | 15 | 0 | `dist/` unavailable, no human approval |
| **Total** | **100** | **49** | **NOT LAUNCH READY** |

## v71 changes with verification scope

1. Shared public-Supabase network transport now rejects redirects, strips browser cookies, disables caching, supports cancellation, and bounds fetch and JSON body deadlines; dedicated mocked runtime checks executed.
2. Saved chat API, public community alerts and profile session isolation hardened. Switching account clears visible chat and invalidates late provider/profile results. Cross-tab auth changes are monitored.
3. Signed-in saved chat JSON export added, with safe source re-validation and without tokens. Backups contain private, unencrypted answers and require careful storage.
4. Separate guest and per-account local study notebook storage slots. Existing guest notes stay in guest scope for deliberate manual migration; browser storage remains readable by other people using the same browser profile.
5. New, **unexecuted** PostgreSQL trigger migration to enforce 20 saved chats per person with per-user transaction locking against concurrent inserts. Added SQL fixtures checking 21st insert rejection and independent user quota.
6. Paused under-13 signup in app/browser client pending guardian verification. Still requires Supabase server-side Auth restriction; client controls alone are bypassable.
7. Added deterministic source-unavailable fallback for explicit local prayer times/events, including Urdu-script and Roman Urdu requests; do not send those requests to the generative model when the official source fails. Improved Urdu answer-mode controls. Added Groq request no-redirect/no-cookie and bounded streaming JSON response handling, checked with actual Node Web-Response mock streams.
8. Restricted PWA offline caching to explicit static app-asset/icon locations and avoided storing private, no-store, cookie-varying responses. Migrated cache generation to purge earlier broadly cached entries.
9. Restricted the extra safeguarding Groq classifier to its official HTTPS endpoint, denied redirected/cookie-bearing requests and capped its JSON responses. Hardened dashboard timetable API parsing to 16 KB and rejected embedded URL credentials.
10. Bound Qur’an API result body size, avoided source-cache/cookie propagation, and left general English/Urdu educational prayer-time questions unaffected by the unavailable-current-timetable gate.
11. Updated older Vitest fixtures to use a simulated PUBLIC Supabase key and match current non-leaking auth error messages. **Vitest remains unrun** because packages aren't installed.

## Explicit limits

The 10 million figure is mostly deterministic/generated repeat cases of numeric reference boundaries and source URLs, **not** independently audited Islamic answers, verified hadiths, users, or live requests. An isolated strict TS pass does not prove the React app compiles. The new database quota has NOT been executed in PostgreSQL. No official mosque endorsement, reviewer invitation, real-user account, production deployment or live payment/provider action has occurred.
