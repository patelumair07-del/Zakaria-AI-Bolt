# Zakaria AI v133 — Real integration unblock attempt

Canonical parent: `Zakaria-AI-v132-COMPLETE-SOURCE.zip`. No rebase onto another fork. Seven main pages, the v132 source review workspace, the v128/v129 security and visual merge, and the Islamic-only policy are preserved.

## Actual code changes

1. New end-to-end **mocked** runtime integration (`scripts/smoke-v133-stack-runtime.mjs`) invokes the genuine frontend chat provider, genuine Supabase Edge handler, production boundary checks, and synthetic Supabase RPC/Groq responses. It tests 11 distinct scenarios, with zero external calls and cleanup of the temporary module.
2. Public anonymous chat no longer sends Supabase publishable keys as fake Bearer tokens. Sends the public key in `apikey` only, consistent with Supabase Edge's `verify_jwt=false` configuration. Authenticated account endpoints remain unchanged.
3. Groq reply processing rejects explicit truncated/filtered/tool completion statuses and oversized generated text. Rejects upstream HTML/text responses posing as a successful JSON response. These fail closed without emitting the model draft.
4. Corrected two old Vitest fixtures that used `test-anon-key`, which the stricter frontend public-key validator legitimately rejects. Updated corresponding bounded live-provider and staging canary fixtures.
5. Wired the v133 integration suite into offline regression and GitHub CI. Added a detailed private staging runbook.

## Verified in this environment

- v133 original-code mocked integration: 11/11 cases passed. **Never called real Supabase or Groq**.
- v88 original mocked Edge routing: 168/168 passed; v97 production fail-closed: 31/31; v95 staging canary test: 18/18; v71 frontend provider network tests: 15/15.
- **298/298 dependency-free suites**, 105,006,626/105,006,626 reported assertions (dominantly repeated synthetic cases); 158 TypeScript/TSX syntax files passed; 18/18 release config; heuristic secret scan passed. Archive integrity verified. This is not semantic typechecking or a real browser build.
- npm cache empty. `npm ci --offline` fails on `yallist@3.1.1`; npm registry, mirror, CDN and direct IP network attempts failed. This is a verified environmental limitation, not a successful build.
- No real Supabase project credentials or live Groq token available. No database/real auth test, HTTPS staging call, approved live provider call or deployment was performed.

## Planning estimates

Preserve previously tracked **IP 99.2%** (not objective completion) and **PLR 55.5%** (no verified launch-gate improvement). More offline checks do not justify raising PLR.

## Next release gate

Install dependencies and build on a network-enabled runner (GitHub Actions supported), then connect a disposable Supabase project with verified trusted-IP semantics and a server-only Groq key for approved staging tests. Follow `docs/V133-REACT-SUPABASE-GROQ-RUNBOOK.md`.
