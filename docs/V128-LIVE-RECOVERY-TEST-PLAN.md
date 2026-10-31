# v128 staging verification — password recovery and cross-account isolation

All scenarios require an authorised disposable Supabase project and two disposable test accounts A and B, never real user accounts. Do not log credentials/tokens.

1. Run deployment CI `npm ci`, `typecheck`, `test`, `build`, and `verify:dist`. Fail closed on errors.
2. Sign in to A in browser and request its reset email. After the reset, confirm A's old browser session is gone and new password works.
3. Sign in to B. Open a valid recovery link for A in same browser session; confirm B remains signed in, private B profile stays B, A's new password works, B's existing credentials remain unchanged.
4. Repeat with A and B roles reversed; ensure a late sign-out from A never replaces/clears B's UI after B signs in in another tab.
5. Simulate malformed or empty `PUT /auth/v1/user` response in staging only. UI must report an uncertain state, preserve all unrelated current sessions and require user to verify by signing in.
6. Test denied browser storage and an expired recovery link; should not silently report confirmed account deletion or sign-out.
7. In browser Network monitor verify no passwords or tokens appear in URL, redirect, public logs, or analytics. Confirm Supabase Auth `/user` responds with the top-level user `id` used by this client.
8. Repeat on Android Chrome, including back/forward navigation and a session change in another tab.
9. Only mark the gate passed after recording the deployed commit SHA, test date, browser, checks and fully scrubbed evidence. Do not publish test tokens in screenshots or reports.

This is a test plan, not a claim the live cases passed.
