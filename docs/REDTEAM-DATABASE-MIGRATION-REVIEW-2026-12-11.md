# REDTEAM database migration review — 2026-12-11

Reviewed branch: `integration/launch-candidate-20261209`
Recorded on: `security/staging-host-allowlist-20261211`
Method: static inspection of all 15 SQL migration files in `supabase/migrations`, selected Edge Function callers, and repository code search for Supabase Storage usage.

## Results

### R1 — Rate-limit infrastructure
- The rate-limit table enables RLS and has no client policies.
- A later migration revokes table DML and RPC execution from PUBLIC, anon and authenticated, then explicitly grants the RPC to service_role.
- The later privacy migration constrains identifiers to fixed-length HMAC formats, validates window boundaries, and bounds stale-row cleanup.
- The Edge Function uses the service-role client and fails closed on missing/malformed RPC results.
- Static review only; deployed role grants and gateway identity remain unverified.

### R2 — Global AI provider budget
- The daily budget table enables RLS and revokes all privileges from PUBLIC, anon and authenticated.
- The SECURITY DEFINER reservation function has a fixed search_path, uses an atomic upsert, saturates at 501, retains a bounded history, and is executable only by service_role.
- The Edge Function reserves budget before paid model invocation.
- This counts provider-call attempts, not tokens or money.

### R3 — Account-deletion attempt limit
- Attempt records are keyed by authenticated Auth user UUID, cascade on account deletion, and have no client grants.
- The SECURITY DEFINER RPC rejects null IDs, serializes concurrent reservations through the primary-key upsert, caps attempts and is executable only by service_role.
- The Edge Function verifies the bearer with Auth, derives the user ID from the verified user, requires explicit confirmation and recent interactive login.
- Static review does not prove JWT claim parsing or Auth AMR behavior against a live Supabase project.

### R4 — Reviewer workflow
- Reviewer membership, proposals, decisions and editorial drafts have RLS enabled.
- Membership is readable by the member but has no client insert/update/delete grants.
- Submitters can submit their own proposals; active reviewers can read the queue and append decisions for other users' proposals.
- Reviewer decisions and drafts are append-only for client roles; no reviewed action publishes or edits chatbot answers.
- Trigger functions impose server timestamps and per-user/per-proposal caps.
- No obvious self-promotion or self-review path was found in the inspected policies. Live RLS tests are still required.

### R5 — Profile age category and signup gate
- The profile category is constrained to a finite set and stores a category rather than exact date of birth.
- The later signup trigger requires a string category and display name, excludes the 'kids' category, and explicitly describes this as self-attestation rather than age verification.
- Existing 'kids' profile categories are reset to NULL, not promoted to an older category.
- This does not prove a person's age. The migration itself says public registration must remain closed until safeguarding and privacy review approves the age-assurance approach.

### R6 — Saved conversations
- User profiles and saved conversations are protected by owner-scoped RLS.
- Database triggers validate JSON structure, size, message roles and source provenance; another trigger serializes and enforces the 20-conversation quota.
- A later migration fixes JSONB operator precedence in source metadata validation.
- These are useful controls, but they require PostgreSQL integration tests with valid and malicious payloads.

### R7 — Storage surface
- Repository search found no Supabase Storage client usage, bucket creation, or `storage.objects` policy migration in the reviewed branch.
- This is not proof that no buckets exist in the hosted Supabase project. Hosted Storage configuration must be inspected separately before launch. Do not create or expose a bucket merely to complete this audit.

## Release blockers / verification gates

1. The migration files and project notes state that these migrations have not been applied to a hosted database. Confirm the isolated staging project's migration history and schema before deploying Edge Functions that depend on these RPCs.
2. Run real PostgreSQL integration tests for RLS, grants, SECURITY DEFINER ownership/search_path, quota concurrency, age-gate behavior, account deletion cascades and saved-chat validation.
3. Inspect hosted Storage buckets and policies directly; repository code search is not a substitute.
4. Verify the Supabase gateway's IP-header overwrite behavior before enabling trusted proxy headers for public chat.
5. Confirm staging-only origins and secrets. Do not copy production secrets into a preview environment.

## Scope and limitations

No SQL was executed. No migration was applied. No live Supabase project, storage bucket, database role, secret or production record was accessed or changed. This is a source-level review, not a penetration test, migration certification or release approval.

## Follow-up staging-host policy hardening

A subsequent review found that the original preview-host expression accepted arbitrary Netlify site names, not just previews belonging to this project. The validator now requires the exact owned site suffix `zakariaai.netlify.app`, while still allowing deployment-specific prefixes. Regression cases now explicitly reject preview hosts belonging to unrelated Netlify sites. The smoke test is committed but has not been executed in a Node runtime.
