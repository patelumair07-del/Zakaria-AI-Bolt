# v122 — Launch gates and observable evidence

**Scope:** Two distinct products share a code repository:
(1) a static, offline learning preview (no user data collection/AI), and
(2) the full React + Supabase + Groq Islamic companion. Do not mix their readiness.

| Gate | Static PWA | Full AI application | Evidence as of 30 Oct 2026 |
|---|---|---|---|
| Public static assets present, exact SHA-256 | Required | N/A | PASS in local package/preflight |
| Seven main pages / browser interactions | Required | Required | PASS for static HTML preview; compiled React browser not run |
| Real service-worker installation and offline reload | Required | Optional | **BLOCKED in sandbox; CI job written, has not run here** |
| Safe HTTPS hosting draft | Required | Later | **Not deployed**; manual Netlify workflow written in v122 |
| Domain ownership and HTTPS | Domain optional | Required for public app | **`zakaria.ai` ownership/availability unverified** |
| React dependency install / locked typecheck / Vitest / build | N/A | Required | **BLOCKED: npm cache missing yallist@3.1.1** |
| Compiled React routes in real Chromium | N/A | Required | **Not executed** |
| Disposable Postgres RLS and migration tests | N/A | Required | **Not executed on real PostgreSQL** |
| Supabase Auth and deletion/rate-limit end-to-end | N/A | Required | **Not executed** |
| Provider safety, sources, costs, live canary | N/A | Required | **Not executed on real services** |
| Privacy, safeguarding and qualified religious-source review | Mandatory before broad publication | Mandatory | **Outstanding formal sign-off** |

## What the new workflow changes

The static website can be published as a Netlify **draft** after its real browser test succeeds on a connected GitHub runner. The draft job requires a manual checkbox, a GitHub environment approval, repository secrets, a strict reviewed-asset allowlist and hash check, and a sanitized draft URL receipt. **No credentials, live chat or private data are uploaded.**

This is a controlled publishing path, not evidence of a successful upload or install. Static drafts may be reachable by anyone with the link. Use additional hosting-level access controls if the review must be genuinely private.

## Unchanged planning estimates

IP: **98.6%**, PLR: **55.5%**. These are not measurements or certification. Do not increase PLR until a real external deployment/build milestone succeeds; real functionality and legal/content reviews outweigh more synthetic assertions.

## Owner's next actions

1. Register/connect a provider-controlled GitHub repository and Netlify **preview-only** site (not the unregistered `zakaria.ai`). Configure the `static-preview` environment and scoped secrets.
2. Trigger the GitHub workflow with `publish_static_preview: true`. Inspect the `static_preview` browser logs and then the safe draft-URL artifact.
3. Confirm actual Android home-screen install, service-worker cache contents, and offline reload at the draft HTTPS address.
4. In parallel run the **existing** app and disposable PostgreSQL jobs on a networked CI runner; investigate any failures rather than bypassing gates.
5. Only after successful private staging, real backend tests and relevant reviews should the complete AI service be considered for production.
