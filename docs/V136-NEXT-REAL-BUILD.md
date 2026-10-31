# Zakaria v136 — next real build and staging procedure

Use the complete v136 source as the sole canonical root in a private GitHub repo. Do not commit secrets, `.env.local`, `node_modules`, or personal chat logs.

1. Run the manual `Zakaria AI - Real React dependency and build proof` GitHub Actions workflow on the reviewed commit. It checks Node 22 and 24 separately using `npm ci` without rewriting `package-lock.json`.
2. Download each Node's `zakaria-v135-ci-status-node-*` evidence if the build fails. Fix the **first actual failure stage**: install, Vitest, typecheck, Vite, compiled dist audit, or Chromium. A successful offline source suite does not replace this run.
3. On green runs, inspect the compiled-build artifacts and original run log; confirm only the intended SHA was built. Do not infer live Supabase or Groq functionality.
4. Prepare a disposable Supabase project, apply migrations in chronological order, test Auth, RLS, shared database rate limits, account-recovery and deletion safeguards, and validate that the true edge gateway **overwrites** malicious caller-supplied `x-forwarded-for` and `x-real-ip` headers.
5. Only when overwrite and formatting are proven should the explicitly trusted gateway setting be enabled in private staging. A missing header must still yield HTTP 503, and spoofing must not create separate rate-limit identities.
6. Configure Groq API secrets only on the server, test approved Islamic questions, citations, Qur'an/hadith retrieval, off-topic refusals, provider failures, timeouts and spending controls; obtain qualified review of religious/safeguarding claims before any public users.

**Local blocker:** The isolated workspace cannot download npm packages and has no verified live staging credentials. Never make a live service claim on the basis of mocked tests.
