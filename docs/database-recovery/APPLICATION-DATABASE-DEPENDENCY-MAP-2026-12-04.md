# Zakaria AI application-to-database dependency map

**Evidence snapshot:** 4 December 2026  
**Source branch inspected:** `recovery/product-baseline-audit-20261130`  
**Source head:** `8ce9d3f40af843b04c44b11af49dc445192ae6a5`  
**Status:** read-only source-to-production mapping; not a migration.

## 1. Why this map exists

The production database contains 13 public tables, but that does not mean all 13 are required to bring the current application back online in development. This map separates tables with confirmed call sites in the inspected app/API/Edge Function code from production-only tables whose current application dependency has not yet been established.

This is a scope-control document. It prevents unnecessary restoration of optional or dormant schema before the core app is working.

## 2. Confirmed current application dependencies

| Table / RPC | Current source call site | Operations observed | Required purpose |
|---|---|---|---|
| `user_profiles` | `src/features/account-api.ts` | POST upsert; GET own profile | Persist display name and age category |
| `saved_conversations` | `src/features/saved-conversations-api.ts` | SELECT, POST, DELETE | List, save and delete the user's own saved chats |
| `community_alerts` | `src/features/community-alerts-api.ts` | Public SELECT | Read published, currently visible community alerts |
| `answer_reviewers` | `src/features/review-proposals-api.ts` | SELECT own active membership | Determine whether reviewer UI can show the review queue |
| `answer_review_proposals` | `src/features/review-proposals-api.ts` | SELECT, INSERT | Submit and list private answer feedback |
| `answer_review_actions` | `src/features/review-proposals-api.ts` | INSERT; nested SELECT | Append review decisions and read review history |
| `answer_review_edit_drafts` | `src/features/review-proposals-api.ts` | INSERT; nested SELECT | Append private reviewer wording suggestions |
| `rate_limit_windows` / `increment_rate_limit` | `supabase/functions/zakaria-ai-chat/index.ts` | Service-side RPC | Shared request rate limiting |
| `ai_provider_daily_budget` / `reserve_ai_provider_daily_call` | `supabase/functions/zakaria-ai-chat/index.ts` | Service-side RPC | Daily provider-call reservation when the provider path is used |
| `account_deletion_attempt_windows` / `reserve_account_deletion_attempt` | `supabase/functions/zakaria-account-delete/index.ts` | Service-side RPC | Bound account-deletion attempts |

**Core runtime target: 10 tables plus the associated RPCs and triggers.** The 10 tables are the ten table rows above; the rate-limit, provider-budget and deletion-attempt RPCs are not additional tables.

The signup age-gate function/trigger on `auth.users` is also required to preserve the account-creation contract. It is not a public application table.

## 3. Operation-level observations

### Account profile

`account-api.ts` posts to `user_profiles?on_conflict=user_id` with `Prefer: resolution=merge-duplicates`. The authenticated role therefore needs SELECT/INSERT/UPDATE access constrained by own-user RLS. Production has those grants and four own-profile policies.

The signup flow sends `display_name` and `age_category` metadata. Production's auth trigger rejects missing or unsupported values before the account metadata can be accepted.

### Saved conversations

`saved-conversations-api.ts`:
- Lists at most 20 saved conversations.
- Inserts a new saved conversation.
- Deletes a selected saved conversation.
- Does not issue a PATCH/UPDATE request in the inspected API module.
- Supports local backup export/import separately from server persistence.

Production grants authenticated CRUD on the table, but the current inspected client uses SELECT/INSERT/DELETE. Keep the server-side 20-row concurrency-safe quota and message/source validation even if the current client does not use every granted operation.

### Community alerts

`community-alerts-api.ts` is a public read path. Production grants SELECT to `anon` and `authenticated`, with RLS limiting rows to published alerts whose publish/start/expiry times make them visible. No browser-side moderation write path was found in the inspected API module. Do not grant public write access.

### Answer feedback and review

`review-proposals-api.ts` uses:
- `answer_reviewers` to check the signed-in user's active reviewer membership.
- `answer_review_proposals` to submit and list proposals.
- `answer_review_actions` to append decisions.
- `answer_review_edit_drafts` to append private reviewer suggestions.

The UI and API describe decisions and edit drafts as append-only. The production grants match this model: authenticated users can insert/select the relevant review rows under RLS; no update/delete grant is present for the append-only action and edit-draft tables.

The production policies prevent a submitter from approving their own proposal and restrict edit-draft writes to active reviewers on another user's proposal. Preserve these exact boundaries.

### Chat rate limit and provider budget

`zakaria-ai-chat/index.ts` calls `increment_rate_limit` and `reserve_ai_provider_daily_call` through server-side Supabase clients. The rate-limit RPC must continue accepting both IP-HMAC and account-HMAC identifiers generated by the deployed Edge Function.

The AI provider remains deliberately disabled in the inspected development function. Do not enable it as part of schema restoration. The provider budget table/function should be recreated and tested without making any paid provider request.

### Account deletion

`zakaria-account-delete/index.ts` calls `reserve_account_deletion_attempt` before the admin deletion operation. Keep this RPC service-only and preserve its saturating counter and rolling time window.

## 4. Production-only tables without a confirmed current call site

These three production tables were not referenced by the inspected current app/API/Edge Function modules:

| Table | Observed design | Initial classification |
|---|---|---|
| `zakaria_personal_records` | Owner-scoped JSONB records; unique per user and record key; authenticated SELECT/INSERT/DELETE | Optional/dormant until a concrete app call site is identified |
| `zakaria_review_drafts` | Owner-scoped draft records; approval fixed to `not_requested`, publication fixed to `not_published`, mosque authorisation fixed to `not_confirmed`; source URL allowlist | Optional/dormant until a concrete app call site is identified |
| `zakaria_encrypted_vaults` | Owner-scoped encrypted envelope JSON; one primary slot per user; strict AES-256-GCM/PBKDF2-SHA256 metadata constraints | Explicitly optional staging vault; do not restore or activate by default |

This is not a claim that these tables are useless or safe to delete. They are production objects with real security constraints. It means the current inspected application source does not yet establish that they belong in the minimum development recovery target.

Before excluding them from a future canonical baseline, complete a repository-wide reference search and inspect the corresponding feature history. If a planned feature needs one, restore it in a separate, explicitly scoped migration with dedicated tests.

## 5. Permission matrix from production

The live production grants support these intended access patterns:

| Table group | anon | authenticated | service_role |
|---|---|---|---|
| Profiles | none | SELECT/INSERT/UPDATE/DELETE, own-row RLS | no ordinary DML needed |
| Saved conversations | none | SELECT/INSERT/UPDATE/DELETE, own-row RLS | no ordinary DML needed |
| Community alerts | SELECT, published-row RLS | SELECT, published-row RLS | administrative DML |
| Review proposals | none | SELECT/INSERT, submitter/reviewer RLS | administrative DML |
| Review actions | none | SELECT/INSERT, active-reviewer and no-self-review RLS | administrative DML |
| Review edit drafts | none | SELECT/INSERT, active-reviewer RLS | administrative DML |
| Reviewer membership | none | SELECT own membership only | administrative DML |
| Rate-limit counters | none | none | function-mediated; table DML is performed by the SECURITY DEFINER function owner |
| Provider budget | none | none | privileged counter RPC/table access |
| Account deletion attempts | none | none | privileged counter RPC/table access |

The table is a summary of inspected grants and policies, not a replacement for the full SQL ACL snapshot. Reconstruct exact grants and RLS expressions in the canonical migration package.

## 6. Recovery scope recommendation

### First restoration target

Restore only the 10 confirmed runtime tables and their exact dependencies:
- `user_profiles`
- `saved_conversations`
- `community_alerts`
- `answer_reviewers`
- `answer_review_proposals`
- `answer_review_actions`
- `answer_review_edit_drafts`
- `rate_limit_windows`
- `ai_provider_daily_budget`
- `account_deletion_attempt_windows`

Also restore:
- the signup age-category trigger on `auth.users`;
- the saved-conversation validation/quota triggers;
- the answer-review submission/decision/edit-draft guards and server timestamp trigger;
- the community-alert updated-at trigger;
- the rate-limit, provider-budget and account-deletion RPCs;
- the required RLS policies, grants, indexes and constraints.

### Deferred scope

Keep the three optional production tables outside the first development recovery pass unless a verified application dependency is found:
- personal records;
- unapproved review drafts;
- encrypted staging vault.

This reduces restoration complexity and avoids bringing sensitive storage features online before their actual UI, lifecycle and tests are ready.

## 7. Test additions implied by the source mapping

- Profile upsert works for the signed-in owner and cannot overwrite another user's profile.
- Saved conversations list/insert/delete work; over-quota insert is rejected even under concurrent requests.
- Community alerts expose only published, currently visible rows to anonymous and authenticated clients.
- A normal user can submit feedback and read only their own proposal history.
- An active reviewer can read the queue and append a decision to another user's proposal.
- A submitter cannot decide their own proposal.
- An inactive/non-reviewer cannot append reviewer actions or edit drafts.
- Review action and edit-draft history cannot be silently overwritten.
- Chat rate limit accepts both HMAC identifier classes and remains fail-closed.
- Provider budget reservation works with the provider disabled and does not initiate a paid request.
- Account deletion reservation is callable only through the trusted server path and enforces the rolling limit.
- Signup rejects unsupported age metadata at the database auth-trigger boundary.

## 8. Boundaries

- This is source-to-schema analysis only.
- No database was modified.
- No Edge Function was deployed.
- No provider was enabled or called.
- No optional vault/personal-record feature was activated.
- No production or development data was copied.
- No migration has been authored or applied from this document.
