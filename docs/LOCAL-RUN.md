# Run Zakaria AI locally

## 1. Start the app

On Windows, double-click `START-ZAKARIA-AI.bat`. On macOS/Linux, run `./start-zakaria-ai.sh`. These launchers install the locked dependencies and start the local development server. Internet access is required for installation.

Or install manually with Node.js 22.12+ (22.x), 24.x, or 26+:

```sh
npm ci
```

## 2. Configure the frontend

Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your own Supabase project.

## 3. Configure the server-side chat function

In Supabase, configure the `ZAKARIA_AI_PROVIDER_KEY` secret (and optionally `ZAKARIA_AI_MODEL`) for the `zakaria-ai-chat` edge function. If approved Sunnah.com API access is obtained, configure `SUNNAH_COM_API_KEY` as an Edge Function secret only; it is not a frontend setting and must never be placed in `.env.local` or any `VITE_` variable. Configure the rate-limit database objects and `SUPABASE_SERVICE_ROLE_KEY` only in the server-side function environment. Never put provider keys or the service-role key in `.env.local` or any `VITE_` variable.

## 4. Run and validate

```sh
npm run verify:offline
npm run scan:secrets
npm run smoke:hadith-lookup
npm run syntax:scan
npm run typecheck
npm test -- --reporter=dot
npm run build
npm run check:zakaria-live
```

The project also has source-level privacy hardening: saved-chat source metadata is allowlisted in the database trigger, and the chat Edge Function HMAC-pseudonymises the client identifier before database rate limiting. Both hardening migrations are unapplied and have only been source-checked; they must be exercised in a disposable non-production Supabase project. Deploy the matching updated Edge Function before applying `20261024170000_privacy_harden_rate_limit_identifiers.sql`, or the database will reject requests from the old raw-identifier code. Client IP forwarding headers are rejected by default. Only set `ZAKARIA_TRUST_PROXY_IP_HEADERS=true` in the Edge Function environment after verifying that the deployed gateway overwrites `x-forwarded-for`/`x-real-ip` and that callers cannot spoof them; otherwise the function intentionally returns HTTP 503 before chat processing. This is an explicit trust decision, not a safe default to switch on blindly.

The app UI can be previewed locally after dependencies install. Without valid Supabase frontend settings, the chat uses clearly labelled demo responses; it does not become a real AI assistant. The app cannot provide provider-backed answers until the Supabase function, rate-limit database objects, and server-side secrets are configured and deployed in a non-production project. The live-source check needs outbound network access. The smoke and integration tests are dependency-free: the former tests parser fixtures, while the latter mocks HTTP responses and exercises the fetch/context boundary; neither replaces a successful live-source check. The events page currently exposes a CMS shortcode placeholder in the public page extraction, so the app intentionally refuses to invent current event details and falls back to the official events/contact pages.

## Verify the project on Windows

Double-click `VERIFY-ZAKARIA-AI.bat` to run all 16 dependency-free source-safety/mock suites, scan for accidental hand-off secrets, attempt a direct live check against the official Zakaria pages, install locked dependencies, run the TypeScript syntax scan, semantic typecheck and standard tests, and attempt a production build. Results are written to `VERIFICATION-REPORT.txt` in the project folder. A failed live check means the official pages could not be verified from that machine or their structure did not match the strict parser; it must not be reported as a pass. The script does not deploy the app or modify hosted services.
