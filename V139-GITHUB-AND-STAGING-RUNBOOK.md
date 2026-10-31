# Zakaria AI v139 — do the REAL build and private staging checks

## 1. Start with the full source (no real secrets)

Extract `Zakaria-AI-v139-COMPLETE-SOURCE.zip` to a clean directory. Do not upload `.env`, credentials, generated build files, `node_modules`, backups, or test-user data. The GitHub Actions workflow files are already included under `.github/workflows`.

Create a **private** GitHub repository controlled by the project owner and upload/commit the extracted source. There is no connected repository in this chat and no remote deployment has been run here. The simplest local git steps, after creating an empty private repo, are:

```bash
git init
git add .
git commit -m "Zakaria AI v139 staging gates"
git branch -M main
git remote add origin <YOUR_PRIVATE_GITHUB_REPOSITORY_URL>
git push -u origin main
```

These commands are examples for the owner's machine, not steps already run. Avoid pasting secrets into commands or chat.

## 2. Real npm/React proof first — NO paid services

In the repository's **Actions** tab select **Zakaria AI - Real React dependency and build proof** → **Run workflow**. Its Node 22/24 matrix runs lockfile checks, `npm ci`, real Vitest, semantic TypeScript check, Vite production build, distribution audit, and Chromium smoke test. It saves safe failure-stage artifacts even when a job fails. Check the **first failing job step**; don't skip it or replace locked dependencies with fake packages.

If installation succeeds but TypeScript/Vitest fails, use the exact error lines from the runner to fix source code and rerun. Do not call the project built until all required stages pass and the compiled artifact is available.

## 3. Private Supabase testing (only after the build)

Create an **isolated disposable** Supabase project; apply the project migrations. Validate real Auth, RLS, PostgreSQL concurrency, account-deletion step-up, saved-chat quotas and trusted client-IP identity before any public access. No production personal data. Your hosting deploy must be from the same tested Git commit, behind approved origins, and return the exact `/build-info.json` revision.

Set GitHub Actions variables `ZAKARIA_STAGING_SUPABASE_URL` and `ZAKARIA_STAGING_EXPECTED_PROJECT_REF` (the exact 20+ character project prefix of the staging URL), and secret `ZAKARIA_STAGING_PUBLIC_KEY` (only a legitimate public/publishable key, never a service-role key). Provider keys live in the Supabase Edge secret manager, not in the browser or GitHub workflow dispatch inputs.

For the main **Zakaria AI CI** manual run, set `staging_url` to the private HTTPS site. The initial run should leave **approve_paid_canary = false**; it still checks React deployment, release revision, browser and CORS where configured. It cannot claim live-provider success.

Only after the operator separately confirms that the project is disposable and paid test credit is approved should the manual run set **approve_paid_canary = true**. Then the pinned project guard must pass before sending a single synthetic Deen question to the paid model. The off-topic question precedes it and should be answered by a fixed server-side refusal.

## 4. What is STILL unverified today

- The npm registry cannot resolve in this workspace, so the real install/build is blocked here.
- No private GitHub repository was connected to execute the hosted jobs.
- No Supabase project or Groq credentials were available for real deployment or paid tests.
- A passing synthetic answer is **not** independent Islamic scholarly approval.

## Scope rules retained

Only Islamic/Deen Q&A, verified mosque knowledge, dawah and tabligh. Never pose as an Imam, Mufti or human, never invent live mosque facts or source citations, and never claim mosque endorsement without verification. Retain the seven-page forest-green/cream/gold design.
