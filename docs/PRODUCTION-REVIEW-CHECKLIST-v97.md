# v97 production-review checklist

Not a release approval. Use private staging and synthetic data only; never post credentials to a reviewer chat.

| Gate | Evidence required | Status in current environment |
|---|---|---|
| Locked npm dependencies | `npm ci` succeeds | BLOCKED (registry/cache) |
| TS + Vitest | Full `npm test` and `npm run typecheck` | BLOCKED |
| Vite production build | `npm run build` and `npm run verify:dist` | BLOCKED |
| Real local React browser | `npm run smoke:browser` against compiled output | BLOCKED |
| Provider fail-closed policy | 31 mocked HTTP integration checks | PASS (source only) |
| Security and regressions | 253 offline suites / 105,004,433 assertions | PASS (offline, mostly repetitive) |
| Schema + RLS | Disposable PostgreSQL/Supabase migration tests | NOT RUN |
| Live hosted UI | HTTPS staging headers + isolated Chromium DOM | NOT RUN |
| Live model | Real Supabase Edge to Groq canary | NOT RUN |
| Source authentication | Qualified scholarly citation/source review | PENDING |
| Privacy and governance | Retention, UK GDPR, safeguarding, branding permission | PENDING |

**Operator handoff:** Connect staging via GitHub Actions secrets/variables, not a source ZIP. Deploy only after the actual application build, secured hosting and all manual checks pass. No real user data in tests. Do not present script-generated or scraped hadith as scholarly verified.
