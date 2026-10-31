# Zakaria AI v119 — domain and installable-app handoff

**Single canonical base:** v118 → v119, preserving all earlier Claude/ChatGPT merges and all seven pages.

## What changed
- Added seven PWA app launcher shortcuts (Daily reflection, Your journey, Ask Zakaria AI, Explore, How it works, Community, Start here), retaining its same-origin manifest app ID and private session-only tools.
- Bumped offline static cache to `zakaria-static-offline-v119`; retains only the four approved public app-shell assets and the fail-closed offline routing policy.
- Added SHA-256 release hashes and `scripts/check-v119-domain-deployment.mjs`; a read-only five-GET verifier comparing HTTPS bytes to this local release. It detects stale files, unexpected redirects and flags missing security headers.
- Added `X-Robots-Tag: noindex, nofollow` for the static site so an unreviewed independent prototype isn't indexed by search engines by default.
- Added `netlify.toml` for full React build (`npm ci && npm run build`, `dist`), separate from the already-built static PWA ZIP.
- Added canonical domain / DNS / app installation runbook `docs/CUSTOM-DOMAIN-AND-PWA-v119.md` and automated regression checks in `npm run verify:offline` and CI.
- Preserved the one-file downloadable edition for opening without hosting or network.

## Domain ownership is NOT completed
A domain such as `zakariaai.uk` is **only a potential choice**, not an available or owned domain. Registrar purchase, DNS and deploy need an account owner's action. The static PWA can use the same primary HTTPS domain as its website; a native Android/iOS app is not produced by a PWA ZIP. This work does not authorize official mosque branding.

## Tests
- `npm run smoke:v119-custom-domain`: **47/47** pass (mocked networking/source contract).
- `npm run verify:offline`: full suite log in top-level handoff.
- `npm run smoke:v116-browser`: **20/20** Chromium interaction checks of single-file edition.
- `node scripts/smoke-v118-installable-chromium.mjs`: **21/21** Chromium HTML interaction checks of hosted edition loaded as a standalone browser fixture.
- TypeScript source syntax, release configuration and secret scans passed.
- `npm ci --offline`: **FAILED** (`yallist@3.1.1` uncached); full React/Vite build, locked semantic typecheck and Vitest NOT completed.
- No remote registrar/DNS action, HTTPS deploy, phone installation, service-worker offline reload, real Supabase/Groq, PostgreSQL integration or qualified religious review was carried out.

## Recommended next steps
1. Open the **standalone HTML file** immediately or extract the static PWA ZIP for HTTPS publication.
2. Register one domain in an account you control; confirm price, availability and naming rights before paying. Publish the static preview to a host and attach the domain under its verified DNS instructions.
3. On a network-connected developer machine, run: `node scripts/check-v119-domain-deployment.mjs https://YOUR-REGISTERED-DOMAIN/`.
4. Test Android Add to Home screen and true offline reload on the actual HTTPS origin.
5. Separately compile and stage React, run disposable PostgreSQL RLS/cleanup, real Supabase Auth and paid AI checks, then seek privacy and qualified Islamic review before public AI launch.

**IP: 98.4% (planning estimate). PLR: 55.5% (unchanged). Not public launch approval.**
