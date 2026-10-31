# v108: account deletion hardening (Claude) on top of v107

Closes the gaps ChatGPT's review found in v106's delete function.

Server (`zakaria-account-delete`, with `_shared/account-delete-guard.ts`):
1. Request body must confirm deletion (`{"confirm":"DELETE"}`); typed DELETE in the UI is no longer the only check.
2. Step-up proof: the session JWT must carry an interactive sign-in (`amr`: password/otp/magiclink/oauth/sso/totp/webauthn)
   within the last 5 minutes. Token refresh, anonymous or missing amr is refused (403, code `recent_login_required`).
   Claims are read only after Supabase Auth has verified the token with getUser().
3. Best-effort per-account attempt limit: 5 attempts per 10 minutes (429). Kept in the function instance, so it resets on
   restart; Supabase Auth's own rate limits still apply. Use a database counter if a hard limit is required.
Client: delete box now asks for the password, signs in again to get a fresh session, then calls the function with the confirmation body.

Tests: `smoke-v108-account-delete-hardening.mjs` (39 assertions, runs the real handler with mocked Supabase);
`smoke-v106-account-delete-cors.mjs` updated for the new requirements (still 40/40); vitest cases added in `account-api.test.ts`
(NOT run here: no registry access).

Still needed before launch: test against a real Supabase staging project (confirm `amr` timestamps appear as expected after
password sign-in and are not refreshed by token refresh), verify database cascade cleanup end to end, and review data retention
wording ("deleted with the account") against logs and backups.
