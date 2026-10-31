# v95 mandatory private-staging release gates

The v94 process had no deployed React or live-provider test. These gates now prevent a static HTML shell, demo-only experience or missing model configuration from receiving a green staging result.

## GitHub workflow_dispatch, staged environment only

Select the `Zakaria AI CI` workflow manually with a valid HTTPS root in `staging_url`. The pipeline checks headers/assets first, then Chrome executable, then actual DOM, then a single live Supabase-to-Groq synthetic Deen request. **Any blocker fails the staged job.** App build and disposable PostgreSQL jobs are separate workflow jobs and MUST also pass. Staged canary may spend a small amount on model inference.

GitHub Actions secrets / vars required (staging):
- variable: `ZAKARIA_STAGING_SUPABASE_URL` (exact Supabase HTTPS project root)
- secret: `ZAKARIA_STAGING_PUBLIC_KEY` (public publishable or legacy anon key; intentionally stored as Actions secret; not service-role)

Frontend build needs `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`; these are public but must refer to staging. The Groq secret `ZAKARIA_AI_PROVIDER_KEY` stays solely in the Edge Function secrets. There are no real keys in this source.

## Run locally (requires a real deployment)

```sh
ZAKARIA_STAGING_URL='https://your-staging-domain.example/' npm run verify:staging
```

Also set `ZAKARIA_STAGING_SUPABASE_URL` and `ZAKARIA_STAGING_PUBLIC_KEY` in the environment for the command; avoid shell history, public CI logs, screenshots and ZIPs containing real credentials.

`npm run verify:staging` calls the deployment HTTP check, Chromium prerequisite, Chromium-mounted React check, and the single live-model canary in order. It fails closed without the destination and credential inputs. It does not assess all API routes, auth, RLS, scholarly correctness, rate limits or incident recovery.

## Required separate release evidence

1. npm lockfile installation plus full Vitest/typecheck/build/dist audit/real built-browser smoke in a network-enabled runner.
2. Disposable PostgreSQL migrations plus least-privilege RLS and isolation tests.
3. Staged user journeys for sign-in/sign-out, reset/delete/export, chat privacy, Deen topic scoping, Quran/hadith unavailable/failure cases and logging hygiene.
4. Independent Islamic scholarship, privacy and safeguarding signoffs; official mosque permission and verified sources.
5. Recovery, back-up and incident response exercises, domain/DNS/TLS and a rollback test.

Until these finish, **do not launch**.
