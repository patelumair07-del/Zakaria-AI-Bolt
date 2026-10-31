# Zakaria AI v112 — tested-code / deployed-code consistency gate

**Scope:** technical staging preflight only, not public release, Islamic endorsement or a formal security assessment.

## Risk addressed

Before v112, the optional HTTPS staging workflow could run in parallel with a failed app build or database migration job. It could also inspect an older deployed site while reporting that the latest codebase's CI and staging checks were green. Neither situation demonstrates that the build under review has been deployed and tested.

## Implementation

1. `npm run build` runs the `prebuild` script, `scripts/emit-build-info.mjs`, generating `public/build-info.json` for Vite's static bundle. The metadata records a 40-character Git commit SHA from a supported build host (`GITHUB_SHA`, `VERCEL_GIT_COMMIT_SHA`, `COMMIT_REF`, or `CF_PAGES_COMMIT_SHA`) and a provider label. Invalid or contradictory SHA variables fail closed. A local build without known revision is marked `local-unverified`, which **never** passes staging revision checks. No secret is included.
2. The production-dist audit refuses an absent, malformed or oversized revision marker. This prevents a green local artifact audit when the expected metadata was omitted. It does **not** prove that metadata is cryptographically authenticated.
3. GitHub Actions `staging` now requires both `app` and `migrations` jobs to succeed. It checks the HTTPS `/build-info.json` revision **before** opening a browser, issuing safe CORS preflights or spending on a single Groq canary. A mismatched commit, missing marker, untrusted URL, HTML fallback or missing no-store/nosniff headers blocks the check.
4. A separate `technical_staging_evidence` job runs only for a manual dispatch with a staging URL. It requires `app`, `migrations`, and `staging` results all to equal `success`. Skipped, cancelled or failed jobs are not green evidence. The GitHub Step Summary explicitly says **NOT approval for public launch**.
5. `npm run verify:release` also emits build metadata before directly invoking the Vite executable. `npm run smoke:v112-technical-release` exercises validators with mocks and source/CI contracts without any external network or model calls.

## Operator walkthrough

- Build and deploy the **same Git commit** to the private HTTPS staging site using a supported host. The host's environment must supply a valid commit SHA; otherwise `local-unverified` blocks staging. Ensure `/build-info.json` is served as JSON with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.
- Keep the app private and user sign-in/test personal data disabled until reviewed. Never put passwords, bearer tokens, Groq keys or service-role credentials in public build metadata, GitHub workflow URL inputs or distributed ZIPs.
- Configure staging Supabase project URL/public key and strict allowed browser origin on the server; apply v110 database migrations before function deployment. The current CI only uses `OPTIONS` for account deletion CORS, and a single synthetic request for the live provider canary. These are **not** full end-to-end Auth/deletion/security tests.
- In GitHub Actions manually dispatch `zakaria-ai-ci.yml` for the matching revision and supply the **staging root HTTPS URL**. The `app`, `migrations`, and then `staging` jobs must pass. A fourth job reports technical staging evidence only when all three succeeded.
- Verify the separate read-only recent-login AMR checker with disposable test accounts and ephemeral tokens in an approved staging operator environment; do not enter tokens into workflow inputs.
- Follow with manual reviews of source citations and Islamic content, safeguarding, Urdu, live mosque information, privacy policies, disabled accounts and retention/backups; treat them as separate approval gates.

## Limits

A public revision marker is **not signed**. A malicious or misconfigured deployment could serve a false SHA. Actual GitHub CI and private deployment access controls still matter. A matching SHA is a necessary version-consistency signal, not proof of semantic correctness, supply-chain authenticity, Islamic verification, live RLS isolation, or public-launch readiness.

Without a reachable private deployed app and project-owned Supabase/Groq credentials, **no staging gate can be executed here**. A source-only run is valid for unit checks only.
