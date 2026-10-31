# Zakaria AI v143 — connected Supabase staging evidence
Last verified: **2026-10-31**, private GitHub branch `zakaria-v143-source-build`.
This document is evidence of **staging**, not authorization to launch publicly or claim mosque endorsement.

## Connected project
- Supabase organization: `Zakaria AI` (Free tier).
- Project ref: `xuibdmkeuuildziobylk`, region `eu-west-1`.
- Restored from inactive; API reported `ACTIVE_HEALTHY`.
- Project had **zero** registered Auth users, public application tables, and Edge Functions before installation.

## Database and RLS
- 14 original v143 SQL migration **contents** applied in source order using the connected Supabase migration tool; all 14 reported success.
- 10 application tables now exist. All 10 have RLS enabled and all were empty at verification.
- Server-only operational tables `rate_limit_windows`, `ai_provider_daily_budget`, and `account_deletion_attempt_windows` have no public policies (deny-by-default by design).
- Public table privileges and function EXECUTE grants inspected. Anonymous users have no read/write access to private tables or paid-provider/rate-limit RPCs.
- Pre-existing `public.rls_auto_enable()` event-trigger helper no longer grants EXECUTE to PUBLIC/anon/authenticated. Supabase advisor no longer reports public SECURITY DEFINER execution.
- Security advisor only reported informational `rls_enabled_no_policy` for the three intentional server-only tables. Performance advisor reports index and `auth.uid()` initialization opportunities; these are not yet optimized.

### Verified live PostgreSQL behaviour
- In a `BEGIN` / `ROLLBACK` transaction under `service_role`, both `increment_rate_limit()` and `reserve_ai_provider_daily_call()` returned sequential counts **1 then 2**.
- A separate rolled-back check confirmed raw IP identifiers and future rate-limit window values are rejected.
- Follow-up read confirmed **zero** rows remained in both operational tables; no paid calls were made.

## Deployed functions (private staging only)
| Function slug | State | Gateway JWT required | Scope |
| --- | --- | --- | --- |
| `zakaria-timetable-staging` | ACTIVE v1 | Yes | Public-source **read-only** timetable parser; no claim of mosque endorsement |
| `zakaria-ai-chat-staging` | ACTIVE v1 | Yes | Actual v143 Edge handler with **three staging-only code overrides** disabling paid Groq generation and the paid secondary classifier |

**Important:** The staging chat upload deliberately replaces the provider key lookup with an empty value, the classifier key with an empty value, and the classifier-enabled flag with `false`. These are upload-only overrides, **not automatically applied** by deploying the unmodified source from GitHub. Never redeploy the unmodified handler to this staging slug without first reviewing its allowed origins, trusted proxy identity, rate limit and provider budget configuration.

The GitHub proof sends **no authorization headers or API keys**. The live endpoints each responded HTTP `401`, confirming JWT enforcement:
https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/41187800078

The actual React production build (npm install, 309 offline suites, 500 Vitest tests, strict TS, Vite and compiled Chromium) also passed after the proof workflow was added:
https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/41187799976

## Critical migration-history compatibility warning
The connected Supabase migration tool assigned **2026-10-31 generated versions** to the 14 applied migrations. GitHub contains the original `supabase/migrations/202610...sql` filenames. Therefore **remote migration history currently does NOT match source filename versions**.

**Do not run `supabase db push` from this repository yet.** First link and examine migration history with the CLI in a reviewed staging environment, then reconcile with the documented Supabase `migration repair` workflow after backing up and comparing the remote schema. Do not blindly re-run SQL, delete migration-history rows, or infer that an empty migration diff means histories match.
Official reference: https://supabase.com/docs/reference/cli/supabase-migration-repair

## Remaining before any public release
1. Establish actual gateway behaviour for trusted client IP forwarding without spoofable chains; leave fail-closed rate limiting in place until proven.
2. Verify caller-origin allowlist, TLS host and deployment revision binding.
3. Build React with the intended project URL and **publishable key only**; audit compiled assets for incorrect project references and leaked server secrets.
4. Run an authorized **JWT-protected** staging request. Current proof covers **unauthenticated rejection**, not a successful request reaching either handler.
5. Check source availability and official mosque approval before publishing live local information.
6. Review safeguarding, account signup and deletion with live Auth accounts and RLS isolation (no live users or accounts tested yet).
7. A live Groq canary requires separately configured server-only credentials, a disposable approved environment, explicit permission for paid use, and provider-budget verification. **No Groq invocation has been verified or charged in this staging work.**

No production `main` branch was changed and no public chat domain or official endorsement was asserted.
