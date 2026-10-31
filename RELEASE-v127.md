# Zakaria AI v127 — Account Safety and Cross-Account Lifecycle Hardening

## Purpose
Concentrate on production-impacting account safety work instead of claiming exponential changes. This release is the successor to v126; the React app design and the seven main full-page tabs are unchanged.

## Changes shipped

1. Validate account email directly at signup, independent of HTML form constraints.
2. Validate account email directly at sign-in.
3. Validate recovery email directly at the account API boundary.
4. Trim valid email input consistently before sending it to Supabase.
5. Reject account emails containing whitespace/control characters, oversized data or missing a domain dot.
6. Reject too-short/oversized signup passwords at the account API boundary.
7. Reject blank and unreasonably oversized login passwords before transmission.
8. Reject password-reset tokens that are missing, tiny, too long or contain whitespace before attaching them as bearer tokens.
9. Enforce new password length using one common API-level function.
10. Restrict production password-reset redirects to HTTPS; permit loopback HTTP only in development.
11. Restrict reset return URLs to the application origin root, without query or fragment.
12. Stop browser-storage read errors from throwing recursively during account restoration.
13. Report blocked storage deletion rather than falsely assuming a local signout succeeded.
14. Introduce clearStoredSessionForAccount: a late signout cannot delete a different account's stored session.
15. Apply the matching-account condition to successful account deletion responses as well.
16. Guard manual sign-in/signup async completions against mid-request session switches.
17. Before permanent deletion, assert that fresh password sign-in resolves to the account shown in the UI.
18. In the deletion UI, reject a session switch during re-authentication.
19. Harden sign-out UI cleanup and status text against blocked browser storage and cross-tab account changes.
20. Add 37 new runtime assertion cases to the existing 25-account-test harness, including cross-account signout/deletion scenarios.
21. Add the expanded runtime suite to the default offline regression and an explicit npm script.
22. Update four older source-structure smoke tests to assert the strengthened safety guarantees without matching obsolete implementation details.

The numbered items are discrete modifications/defensive behaviours, NOT 22 independent user features.

## Evidence (local only)
- Dependency-free regression: 288/288 suites, 105,006,171/105,006,171 assertions. Source safety and mocks do not replace live services.
- Actual account API runtime harness with mock Supabase HTTP responses: 62/62 checks (25 inherited + 37 newly added).
- Targeted global TypeScript strict check for account API and its imports: exit 0 (TypeScript 5.8.3).
- TS/TSX syntax scan: 154 files. No semantic app-wide typecheck.
- Release config smoke: 18/18. Secret heuristic scan passed.
- Real compiled React/Vite build: not run / dependency installation still unavailable in this environment.
- Real Supabase PostgreSQL/auth, Groq, production hosting, HTTPS draft and service-worker install: not verified.

## Integrity and readiness
- Canonical v127 full-source ZIP contains the updated React and Supabase source plus regression tooling.
- Static PWA website shell is the unchanged v124 design; it has no live AI, login, or community feed.
- Seven main full-page navigation tabs remain intact.
- IP and PLR are internal planning estimates only: hold previous IP 98.6%, PLR 55.5% until real integrated staging evidence exists.
- App remains independent, without official mosque endorsement.

## Next external launch gates
1. In a network-enabled CI environment: `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run verify:dist`.
2. On a disposable real PostgreSQL instance: run all SQL migrations and RLS checks.
3. Verify deployed edge auth, Groq answer/evidence/safeguarding, CORS and accurate source citations.
4. Publish only approved public static draft to HTTPS and run the remote asset/header/Chromium PWA checks; then stage the full React app separately.
5. Register and verify any custom domain before configuring production DNS.
