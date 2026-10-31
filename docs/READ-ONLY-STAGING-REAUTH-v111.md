# v111 — Read-only Supabase account reauthentication verification

**Purpose:** Disambiguate a real fresh interactive password sign-in from a refreshed token whose original login took place more than five minutes ago. The current account-deletion Edge Function relies on Supabase JWT `amr` entries. These checks do not exercise or authorise deletion.

## What the new check actually does

`npm run verify:staging:reauth` reads four environment variables:

- `ZAKARIA_STAGING_SUPABASE_URL`: a **private disposable** Supabase project HTTPS root (must be an exact Supabase-owned `.supabase.co` or `.supabase.in` project host, with at least 20-character project reference).
- `ZAKARIA_STAGING_PUBLIC_KEY`: that project's publishable or anon key, **not** the service-role key.
- `ZAKARIA_STAGING_FRESH_AUTH_JWT`: an ephemeral *access token* from interactive password sign-in within the last 5 minutes.
- `ZAKARIA_STAGING_REFRESHED_AUTH_JWT`: an access token minted by refreshing a **previously authenticated account session** whose interactive login occurred more than 5 minutes earlier (the same test user).

These tokens are runtime secrets. **Never paste them into ChatGPT, email, GitHub Actions workflow inputs, version control, browser screenshots, or log files.** Use an approved local shell secret source or temporary secure staging runner with masked ephemeral environment variables. Do not print full tokens, dump the environment, or enable shell tracing. Delete the test credentials after the check.

The checker validates local JWT structure/issuer/subject/role and the same AMR time policy as the Edge Function, then performs exactly two read-only `GET https://<project>/auth/v1/user` requests with the public key and each test token. It verifies Auth returns the **same server-verified user ID** for both tokens. It never contacts `zakaria-account-delete`, uses a service-role key, sends a password, POSTs a body, or queries the language model. Responses are bounded. All failures are deliberately reported as a generic error, without JWTs, IDs, URLs or personal data.

The library's deterministic check can be exercised without credentials using `npm run smoke:v111-staging-reauth` (mocked Auth GET). It runs in the dependency-free suite and CI.

## Important limitations and workflow

1. First obtain consent from the project owner and configure a dedicated **disposable** staging user. Ensure the account is not real and the test is compatible with the staging project's authentication settings.
2. Have a maintainer acquire the **older refreshed** access token from a sign-in more than 5 minutes ago, and then do a new password sign-in for a fresh access token. Both must refer to the same staging user. **Refreshing a token immediately after a fresh sign-in is not a useful negative test** and should fail this check.
3. Run the checker with secret environment variables only; expect PASS, or a generic FAIL without leakage. The older refreshed token must still be valid according to Supabase Auth. If it has expired or been revoked, the test must fail until a valid refreshed token is obtained.
4. Run this as a manual **opt-in** staging gate, not the default GitHub workflow. Static GitHub secrets are inappropriate for JWTs which should expire quickly, and dispatch inputs could leak them.
5. Verify separately that the actual deployed delete handler returns 403 for stale reauthentication and 429 on the sixth attempt, **only using an explicitly designed disposable account and a pre-approved safe test plan**. Never use this read-only check as permission to delete real accounts.
6. In staging, also run migration/RLS tests, database cascade cleanup, verified origin preflight, real compiled browser checks, account deletion after a fresh sign-in, refresh-only rejection, rollback/failure behaviour, and review the record/log/backup retention policy before public launch.

**Known risk:** This is a bounded **integration probe**, not proof that `hasRecentInteractiveLogin` sees the same AMR entry in every Supabase Auth configuration. If staging tokens do not contain the expected AMR timestamps, the check fails closed and the release must remain blocked. The deletion endpoint's in-memory/mocked unit success does not supersede live evidence.

**No change to the seven primary tabs or Zakaria visual identity.**
