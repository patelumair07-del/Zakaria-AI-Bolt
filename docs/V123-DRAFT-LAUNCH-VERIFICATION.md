# v123 — actually verify a hosted Netlify static preview

## What is deployable today

The **static offline learning preview** is exactly the eight reviewed files from `installable-website/`, with seven primary navigation tabs. It is not a live Islamic AI chatbot, is not an officially endorsed mosque service, and has no real accounts, Supabase, Groq or live mosque timetable. No personal reflections or secret credentials belong in a public preview.

The canonical full React + Supabase + Groq application is separate and must pass its own compiled-build, database/RLS, staging and editorial checks.

## Human owner setup — no secrets in chat or uploaded ZIPs

1. Review the `static_draft_publish` job in `.github/workflows/zakaria-ai-ci.yml`, then place the canonical source inside an **owner-controlled GitHub repo**. The repo must use a network-enabled GitHub runner (Node 22, Chrome/Chromium). Do not put private credentials in the repository.
2. Create a dedicated **Netlify preview-only site**, separate from any production domain. Disable automatic production deployment from this GitHub branch at Netlify. This job is intentionally limited to a draft deployment and must never connect to `zakaria.ai` without a separate verified ownership and release process.
3. In GitHub Settings → Environments, create environment `static-preview` and add **required reviewers / restricted branch deployment rules**. A name alone does **not** guarantee that approval is enforced; the owner has to configure this policy.
4. In GitHub Actions secrets for that environment, configure `NETLIFY_SITE_ID` (a valid project ID UUID) and `NETLIFY_AUTH_TOKEN` (a narrowly scoped deploy credential). Keep values out of source, issues, logs, chat and ZIP exports.
5. Run Actions → **Zakaria AI CI** → **Run workflow**. Set `publish_static_preview=true` and leave `staging_url` empty unless you separately configured full application staging. Approve the environment only after reviewing the same Git SHA.
6. The `static_preview` job must first pass the real HTTP asset test, v122 deployment preflight, v123 publish-contract tests, real Chromium service-worker installation and offline reload, and exact reviewed eight-file package test. Any failure prevents the draft job.
7. The `static_draft_publish` job runs a fingerprint/secret/context preflight, and then `netlify deploy --dir=installable-website --json --no-build` (**not `--prod`**). This explicit `--no-build` is critical because the repository root `netlify.toml` is intended for the full React app.
8. The JSON receipt is checked for a deploy-specific HTTPS `*.netlify.app` draft host. **Before uploading any approval artifact**, the job must now request the five actual public HTTPS assets, match exact canonical SHA-256 fingerprints, and verify the expected noindex, CSP, frame, MIME, referrer, permission and critical cache headers. It refuses any mismatched Git SHA, unexpected hostname, HTTP failure or redirect, old assets, or unsafe headers.
9. If and only if the network postflight passes, download the artifact **`zakaria-static-verified-draft`**, which includes `v122-static-draft-receipt.json` and `v123-static-draft-verification.json`. Verify the Git revision and open its draft URL in a real mobile/Android browser to test Add to Home Screen, seven tabs, cache install, offline reload and manual privacy review.

## Evidence boundaries

The new 38 local checks use **simulated network responses** and exercise the fail-closed validation logic. They are not proof that Netlify works, the remote website exists, or an Android installation succeeds. The CI workflow has been authored but **not executed on GitHub** in this session; the remote postflight has **not succeeded** in this session.

Draft URLs are **unlisted, not private**; anyone given the URL can visit the page. A truly private review needs separately configured platform-level authentication. Never share a draft URL containing private data. The full application, authenticated users and live AI are not in this draft.

## Troubleshooting if GitHub CI fails

- PWA browser gate: inspect the `static_preview` job output, especially Chromium launch, SW control and offline reload. Do not bypass failed service-worker checks.
- CLI fails trying a React build: verify the command includes `--no-build` and points to `installable-website`, not `dist/`.
- Remote check sees wrong bytes: wait for CDN propagation or diagnose Netlify site ID/config; the checker retries four times but never accepts a hash mismatch.
- Security header missing: verify that Netlify honours `installable-website/_headers` and that the deployed content truly comes from this static folder. Do **not** weaken the postflight check to make it green.
- Deployed URL is a stable production domain, not deploy-specific: the receipt checker deliberately rejects it; do not set `--prod`, `--prod-if-unlocked` or alias production context.
- React/Vitest/Supabase/Groq staging: those are independent jobs and remain mandatory for a complete public AI companion.

**Progress is not unlocked by writing this workflow.** Increase PLR only after reviewing a real GitHub CI run and verified hosted result; the static preview may then be marked hosted, while the full AI app remains separately gated.
