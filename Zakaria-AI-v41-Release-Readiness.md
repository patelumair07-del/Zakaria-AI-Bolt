# Zakaria AI v41 — Release readiness

Status: **Prototype; not ready for public release or external review as a final approval candidate.**

## This pass
Added four regression tests around malformed runtime inputs and result-limit edge cases in the knowledge retrieval layer. No new religious claims or local mosque facts were added.

## Must be completed before the user's final review handoff
1. Install dependencies reliably and pass `npm run typecheck`, `npm test`, and `npm run build`.
2. Test live AI-provider behavior and source/citation handling against controlled fixtures and then approved live configuration.
3. Run database migration tests against PostgreSQL and validate Supabase auth, persistence, account deletion, rate limiting, and trusted-proxy configuration.
4. Perform browser/mobile accessibility and privacy checks, including local journal data behavior and saved chat deletion.
5. Review all religious content and source attributions with qualified human reviewers; verify any local mosque data directly with authorized official sources.
6. Obtain explicit permission for any use of mosque branding, recordings, announcements, or implied association; the app must not imply official endorsement.
7. Resolve every blocker in `Zakaria-AI-v40-Release-Readiness.md` and produce a final reviewer pack with editable feedback/change tracking.

## Important distinction
Passing offline tests is not a release sign-off. The source review bundle and standalone preview are review aids, not proof that the production app is operational.
