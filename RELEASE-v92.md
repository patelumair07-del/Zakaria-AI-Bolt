# Zakaria AI v92 — Maintainer and reviewer handoff

This is an **editable full-source ZIP** built from the prior v91 ZIP. It does not contain the project's node_modules, production environment configuration, Groq token, deployed Supabase project, or database state.

## What's new

- Identified private current input no longer needs to reach the app's server during the normal browser flow. The visible “Send anyway” bypass was removed.
- The chat hook and live-provider transport independently enforce this limit, including scripted/preset submissions. Blocked content is not appended to normal chat history through these paths.
- Local fixed safeguarding replies remain available. If the disclosure includes recognised private details, the hook does not repeat the original message in the transcript.
- Data handling notices distinguish the normal browser flow from direct API requests that still reach the server.

## Reproducing checked tests

```bash
npm run smoke:v92-private-send
npm run verify:offline
npm run syntax:scan
npm run scan:secrets
```

On the supplied offline runner: v92 checks **38/38**; overall dependency-free checks **10,003,268/10,003,268 across 106 suites**; syntax-only scan **125/125 TS/TSX files**. A focused semantic TypeScript check of the shared detector and privacy preflight also passed. Full npm-dependent build and Vitest were not verified.

## Do not mistake this for production sign-off

- Estimated implementation: **91.5%**. Verified production readiness: **52.0%**.
- An `npm ci` attempt did not complete; `npm run build` fails because required external package type definitions are absent. No built React UI, live provider, authenticated Supabase PostgreSQL migrations/RLS, staging site, security audit, or scholarly review exists in this handoff.
- Sensitive data recognition is heuristic. Never test with real secrets or personal information. Use dedicated synthetic examples.
- See `docs/PROJECT-PROGRESS-v92.md` for exact scope, blockers, and release gates.
