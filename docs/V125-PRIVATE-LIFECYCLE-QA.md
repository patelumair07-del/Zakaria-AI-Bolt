# Private-session exit acceptance checks — v125

1. Open the real React app at the seven top-level pages, enter a *synthetic*, non-sensitive draft question, and opt into sharing history. Switching between the internal pages should preserve both during the same open document.
2. Navigate away from the domain, then go Back. The draft question, sharing opt-in, transient chat transcript and reflection text must be cleared.
3. Start password recovery using a disposable test account only, open the Account page, then navigate away/back. The token and new password form fields must not be restored.
4. Start deletion confirmation with a disposable test account, enter a synthetic password, then navigate away/back; password and confirmation must clear and deletion must **not** be requested.
5. Verify normal sign-in and account session are not silently revoked by an internal route change; browser-based password managers may still offer autofill.
6. On a real Supabase staging project, verify password reset *email delivery*, configured redirect and session/token handling end to end; source-level smoke checks cannot replace these.
7. Do not use actual passwords, religious disclosures, health details, or personally identifying data in captured screenshots or test logs.

This review remains **pending** until a real compiled React app can be tested on a configured staging host.
