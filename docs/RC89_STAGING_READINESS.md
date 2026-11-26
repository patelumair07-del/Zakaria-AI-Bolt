# RC89 — staging AI readiness and safe workaround plan

The staging and release safeguards remain unchanged. This branch documents readiness only; it does not deploy functions, apply migrations, enable staging AI, or authorise production changes.

## RC91 — rate-limit counter retention review

Static review of the original rate-limit migrations found that `rate_limit_windows` had no cleanup mechanism. The migration comments explicitly deferred cleanup, which meant fixed-window rows could accumulate indefinitely.

PR #22 now contains migration `20261126180500_bounded_rate_limit_retention.sql` (commit `bafeb0ae30ce686cf943c5eb28e6a6769e01ba3f`) with these changes:
- Adds an index on `window_start` to support stale-row selection.
- The existing service-role-only `increment_rate_limit` RPC opportunistically deletes at most 500 rows older than 24 hours per call.
- Validates the identifier length and positive window timestamp before touching the table.
- Retains `SECURITY DEFINER`, fixed `search_path`, and explicit revocation from PUBLIC, anon and authenticated, with EXECUTE granted only to service_role.
- Does not require pg_cron and does not add any new edge endpoint.

Limitations:
- This is bounded opportunistic cleanup, not a scheduled retention guarantee. If the endpoint receives no traffic, old rows remain until the next RPC call.
- A large historical backlog is drained over multiple calls, at no more than 500 deletions per call.
- The migration is committed but has not been applied to any database. SQL execution and concurrency behaviour have not been tested.
- No production or staging database was changed.

## Existing staging readiness controls

The frontend staging session helper supplies a live-AI access token only when staging authentication, a valid non-expired verified session, and the live-AI staging flag are all enabled. The provider accepts only the known function slugs `zakaria-ai-chat` and `zakaria-ai-chat-staging`.

The repository config declares only `zakaria-ai-chat`. No separately deployed staging endpoint has been verified. Do not enable staging live AI or point it at production as a workaround.

Before any staging endpoint exists, separately verify project isolation, staging-only origin, verified non-anonymous JWTs, fail-closed account rate limiting, staging-only provider secrets and spend caps, two-account isolation, anonymous/expired token rejection, wrong-origin rejection, provider timeouts, cancellation, payload limits and citation safeguards. Obtain explicit staging deployment permission first.

## CI execution blocker

GitHub-hosted Linux and Windows workflows repeatedly failed before recording any steps, with no retrievable logs. This is not evidence of application test failure or success. An isolated Vercel sandbox could not clone the private repository because it had no GitHub credentials. No credentials were copied and no access controls were bypassed.

The next viable verification route is an authorised self-hosted runner or a separate authorised environment with private-repository access. Run the exact commit and preserve full logs. Local/mock tests remain supplemental evidence, not deployed staging acceptance.

## Release gate

No merge, production deployment, staging deployment, database mutation, secret inspection, SSO change, or religious-content publication is authorised by this document. These require separate explicit approval.
