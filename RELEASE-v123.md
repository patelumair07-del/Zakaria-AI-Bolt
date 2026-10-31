# Zakaria AI v123 — verified draft delivery, no implicit React build

**Canonical input:** v122 source ZIP. This is an incremental, single-branch patch; the seven primary tabs, v120 offline PWA public bytes, Islamic/safeguarding content, privacy, account-deletion and consent protections remain unchanged.

## Actual improvements

1. **Closed a Netlify draft deployment ambiguity:** the publish command now has `--no-build`. Root `netlify.toml` targets the **full React application** (`npm ci && npm run build`, `dist/`), whereas draft publication targets the **reviewed offline-only files** in `installable-website/`. This option prevents invoking that full React build during a static preview deploy. Netlify documents draft-by-default deployments and explicit `--no-build`.
2. **Published-site attestation** via `scripts/check-v123-hosted-draft.mjs`: after Netlify reports success, the CI job fetches five deployed HTTPS assets from the deploy-specific `.netlify.app` draft URL, checks each exact SHA-256 against the local canonical fingerprint manifest, enforces important security/privacy headers, and checks no-cache policies for HTML/SW/manifest. It refuses redirect, unexpected host, old/changed assets, mismatched Git SHA, oversized responses and any missing protection. Download is bounded with streaming and has a deadline.
3. **No false-positive release receipt:** CI will upload a sanitized success artifact only after that **actual remote HTTP check** passes. It contains no authentication credentials, only draft URL, revision, exact-hash and header-validation results. There is no `--prod` nor custom-domain promotion.
4. Added 38 focused local **simulated response** assertions for postflight verification. CI's `static_preview` gate runs them before a manual draft can start.

## Locally executed evidence

- **285/285 offline suites**, **105,005,984/105,005,984 assertions** (many are repetitive synthetic tests, not production evidence).
- **38/38** focused postflight fixtures; these simulate Netlify responses and **did not contact Netlify**.
- **52/52** prior publish preflight fixtures preserved.
- Local HTTP assets, static design Chromium interactions, and scan/config/type-syntax gates checked; see attached logs.
- CI GitHub Actions YAML parsed, six jobs found.
- `npm ci --offline` failed: npm cache misses `yallist@3.1.1`. No React build, real PostgreSQL, Supabase/Groq integration, hosted Netlify deployment, or Android PWA installation was completed.
- Real Chromium service-worker offline test in this restricted sandbox remains blocked navigating to loopback; it remains a required GitHub runner gate, not an achieved success here.

## Operator action needed

Follow `docs/V123-DRAFT-LAUNCH-VERIFICATION.md`: connect an owner-controlled GitHub repository and a *separate* Netlify draft-review site; explicitly configure a `static-preview` environment with required reviewer approval; add scoped `NETLIFY_SITE_ID` and `NETLIFY_AUTH_TOKEN` as GitHub secrets; run manual workflow with preview opt-in; inspect the resulting `zakaria-static-verified-draft` artifact only **after** both PWA browser and real hosted asset checks pass. Treat the public-unlisted HTTPS draft as non-private. The full React AI application has separate staging and safeguarding gates.

**Planning estimates unchanged:** IP **98.6%**, PLR **55.5%**. These are subjective estimates, not certification. A local change in deployment checks is not proof of remote hosting, production readiness, or domain ownership. `zakaria.ai` has not been acquired or linked here.
