# Zakaria AI v38 — release-readiness record

## v38 patch
- Clipboard failure now shows the actual prepared answer-review report in a labelled read-only field for manual selection/copying.
- The report stays in component memory; no automatic network request or persistent storage was added.
- Keyboard focus styling added; smoke assertions expanded to 22.

## Local verification
- Answer-feedback smoke: 22/22 assertions passed.
- Offline dependency-free suites: 922/922 assertions across 39 suites passed.
- Syntax scan: 87 TypeScript/TSX files transpiled, zero syntax diagnostics; this is not semantic typechecking.
- Secret scan: no disallowed `.env` files or recognised high-confidence token patterns; heuristic only.

## Still not verified
- `npm ci` / full dependency install, semantic typecheck, full Vitest, production build.
- PostgreSQL migration test and non-production Supabase checks for auth, saved chats, deletion, rate limiting and trusted proxy configuration.
- Real browser, mobile, keyboard-only and screen-reader behaviour.
- Human review by qualified Islamic scholar, safeguarding lead, privacy reviewer and an authorised mosque representative.

## Deployment decision
Do not pilot or present as an official mosque service until release gates and permission are satisfied. Keep the Islam/Deen-only scope, avoid invented local details or religious citations, and refer personal rulings to qualified scholars.
