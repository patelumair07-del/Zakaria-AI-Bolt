# RC49 — staging operational evidence and acceptance integrity

25 November 2026. Existing project only; read-only inspections, no data records retrieved, no account creation, mutation, paid model request or deployment. Branch base 630c71868be9e4d8675a7282ba22d23a4063abf0.

## Observed infrastructure
- Supabase project ACTIVE_HEALTHY, 13 public tables all RLS-enabled (catalog query). Three Zakaria record tables have authenticated SELECT/INSERT/DELETE grants only, no anon CRUD or authenticated UPDATE; three policies each, owner `auth.uid() = user_id`, nonanonymous check, review draft insert also restricts approval/publication/authorisation flags. Older profile/conversation owner policies inspected; not included in synthetic plan acceptance.
- Internal account deletion, provider budget and rate-limit tables: no anon or authenticated CRUD, no policies. Security advisor returned three INFO no-policy findings, consistent with restricted grants. Three matched quota/deletion RPC functions SECURITY DEFINER with no client EXECUTE; not a comprehensive RPC or service-role audit.
- Nine `BEGIN READ ONLY; SET LOCAL ROLE authenticated; SET LOCAL request.jwt.claims = ...; EXPLAIN (FORMAT JSON, costs off) SELECT user_id ...; ROLLBACK;` checks using synthetic UUIDs, both cross-owner directions and an anonymous claim for each of the three record tables. 9/9 plans contained a target ownership One-Time Filter, anonymous gate and expected relation. EXPLAIN without ANALYZE; not executed CRUD, JWT authentication, or proof of actual account isolation. No real accounts or rows accessed. First response-parser attempt failed because it matched the result's warning text; reran with anchored delimiters successfully.
- Active `zakaria-ai-chat-staging` and `zakaria-timetable-staging`, version 2, verify_jwt true. Deployed AI source includes a different shared module set than RC46; do not assume current branch equals deployed code. No calls or deployments.
- Vercel `zakaria-ai-preview-lab`: SSO protection enabled for all deployments, three historical READY deployments, latest source file listing pre-dates RC49. No verified matching commit, browser test or deployment performed. Previous sandbox stopped, connected desktop offline; local registry/GitHub DNS unavailable. CI run 45568267888 failed all three jobs with no recorded steps; cause unconfirmed.

## Code changes
Bound frontend authentication JSON reads through the existing strict UTF-8 streaming reader, cancel unread rejected bodies, require nonanonymous response shape, UUID and integer expiry, retain only token and expiry in memory. Validator is not cryptographic JWT verification. Strengthened live two-account harness: no redirects, no cache, omit credentials; unexpected service failures no longer count as denial; real test still requires two disposable confirmed accounts. Added offline shape checks, Vitest cases, progress UI and browser regression. 44 direct generated-function assertions passed; not full tests. No app storage format changes.

## Evidence awards
IP 78 unchanged. VP 40→42 (2/5 staging identity configuration, remaining 3 requires actual live integration). LPR 10→12 (2/15 identity prerequisites, remaining 13 requires real accounts and production acceptance). These are internal planning judgements under original weight totals, not independent certifications. No hosting or AI launch points awarded from older infrastructure. 85/50 intermediate path recalculated; 100/100 ultimate.

## Next mandatory gates
1. Restore full locked build and browser CI; secure private exact-commit staging preview, rollback evidence.
2. Dedicated disposable confirmed test accounts (no personal student records), real API sign-in, bidirectional CRUD/forged-owner tests, cleanup and logout, browser cross-session privacy. Never place credentials in GitHub source, logs or evidence artifacts.
3. Align deployed staging Edge source with reviewed candidate and review provider budget/authorised source pipeline; no paid request until explicitly permitted.
4. Independent privacy, physical-device and religious review; institutional approval and official publishing remain hard gates.
