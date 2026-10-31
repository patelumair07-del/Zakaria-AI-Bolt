# v127 production evidence matrix

| Gate | What is actually known | Status |
| --- | --- | --- |
| Real browser account API boundary with mocked Supabase | 62 assertions pass in Node with injected fetch/storage | PASSED locally |
| Full offline regression | 288 suites, 105,006,171 assertions | PASSED locally |
| Targeted account TypeScript | Strict `tsc` for account-api.ts plus imports | PASSED locally |
| All app typecheck / React build | npm dependencies unavailable in this runtime | BLOCKED |
| Real Supabase Auth and migrations | No production/staging credentials or PostgreSQL | NOT TESTED |
| Real Groq assistant and safety behaviour | No deployed Supabase edge function/provider | NOT TESTED |
| Real draft URL & remote HTTPS checks | No connected hosting account | NOT TESTED |
| Android PWA install and offline SW reload | Prior Chromium local-origin navigation blocked | NOT TESTED |
| Domain ownership | `zakaria.ai` unconfirmed | NOT TESTED |

Do not count mock responses as live integrations. Do not increase PLR solely for additional fixture tests.
