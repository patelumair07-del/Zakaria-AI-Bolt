# v138 — How to verify the actual React → Supabase → Groq chain

The source-only/offline tests are not an alternative to a real deployed staging run. Keep the following contexts separate.

## A. Build proof (no backend credentials needed)

Run `zakaria-real-react-build.yml` in the private repository. It runs the exact locked `npm ci`, Vitest, full semantic TypeScript checking, Vite production build, compiled distribution audit and Chromium browser smoke on Node 22 and Node 24. It must upload `dist/` only after all pass. Failed-stage artifacts explain where the build stopped. Do not use the standalone offline HTML as evidence of a functional React app.

## B. Private staging requirements

An authorised operator prepares an isolated Supabase project, applies the reviewed migrations, deploys the chat and account Edge Functions, verifies account/RLS/gateway behaviour, configures the exact allowed HTTPS site origin, and injects the Groq provider key into **Supabase function secrets**, never into `VITE_` variables, source control, CI logs, or a chat message. The trusted proxy must overwrite the forwarding header to a single canonical IP. Without it the chat handler correctly returns 503.

The opt-in GitHub workflow dispatch uses a verified canonical HTTPS `staging_url` (no credentials in workflow inputs), a private or otherwise access-controlled staging environment, project URL in the repository variable `ZAKARIA_STAGING_SUPABASE_URL`, and public/publishable key in the repository secret `ZAKARIA_STAGING_PUBLIC_KEY`. The actual model key is a server-only Supabase secret. Configure a tiny approved test budget.

The staging job first checks the deployed compiled React assets, revision, browser navigation and safe OPTIONS responses. Next it runs `scripts/check-live-staging-provider.mjs`. Phase 1 sends the exact non-Islamic hardware question, requires a fixed Islamic-only refusal and **blocks phase 2 if anything is wrong**. Phase 2 sends a single benign wudu question, expects an actual non-fallback live answer, and checks a few limited structural signs. The two questions contain no personal information. A green run is not a religious assessment.

**What this cannot prove:** it does not authenticate proxy identity, conclusively prove zero provider spend in phase 1, establish every RLS policy, audit persistent log/backup retention, assess doctrinal soundness, or show public readiness. Inspect authoritative gateway logs, RPC quota tables and Groq usage telemetry separately (without sharing credentials or private chat content).

## C. Local non-live checks

```
node scripts/smoke-v138-staging-scope-and-provider.mjs
node scripts/smoke-v95-provider-canary.mjs
npm run smoke:v133-stack
npm run verify:offline
```

Every network operation in these four commands is mocked; do not report them as live Supabase/Groq results.
