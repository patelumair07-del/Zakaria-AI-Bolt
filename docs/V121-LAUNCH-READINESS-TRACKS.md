# Zakaria AI v121 — launch-readiness tracks (30 October 2026)

**Canonical base:** v120. Keep seven main pages and v107–v120 safeguarding, auth and account-deletion protections. **Not officially endorsed by Zakaria Masjid.**

## A: Static, downloadable / installable Deen learning preview

- The static website does **not** provide real AI answers, account sign-in, or live mosque updates. Do not promote it as the full AI product.
- Existing static shell is **v120** unchanged; v121 adds actual HTTP probes and a CI gate for a real Chromium SW / Cache Storage installation & offline reload.
- `npm run smoke:v121-local-http-assets` makes real loopback HTTP requests for the HTML, manifest, service worker, icons and refusal paths. This is useful source-level/HTTP evidence only.
- `npm run smoke:v121-real-pwa-browser` opens the real site in Chromium on `http://127.0.0.1`, awaits its service worker, checks its *real* cache and tests offline navigation by making the HTTP server unavailable. It **must not be replaced with a mocked fixture for release signoff**. This sandbox cannot navigate local HTTP in its Chromium build and correctly reports failure; try it on a GitHub-hosted runner or normal computer.
- `.github/workflows/zakaria-ai-ci.yml` has a new `static_preview` job. It does not depend on React/npm dependencies; it only uploads the static ZIP **if** the actual Chromium offline test passes in the CI environment. Check GitHub Actions logs; source code alone is not a passing deployment.
- Use `python3 scripts/package-v121-static.py` for an 8-file ZIP rooted at `index.html`, with exact SHA-256 checks. The ZIP contains no secrets or server code. A fingerprint mismatch fails packaging.
- Before sharing: check actual HTTPS with hosting provider, service worker scope, install prompt, phone offline reload and privacy. `zakaria.ai` is a **proposed** domain, not registered or verified available. Never claim ownership or a live URL.

## B: Full React / Supabase / Groq assistant

**Blocking evidence:** `npm ci` still fails in this container (`EAI_AGAIN` / missing cache `yallist@3.1.1`); no real built React app, completed Vitest run, staging deployment, operational auth/RLS, live Groq, or approved Islamic content. Offline/synthetic suites do not replace these gates.

Required promotion order on a disposable, network-enabled CI environment:
1. `npm ci` (lockfile). `npm test -- --reporter=dot`; `npm run typecheck`; `npm run build`; `npm run verify:dist`.
2. Actual compiled React Chromium test for seven page routes; verify responsive layout, chat consent and no fake mosque data.
3. Disposable PostgreSQL migrations/RLS and failure tests; real Supabase step-up login, cross-account isolation, account-deletion cascade, shared attempt limiter.
4. Private HTTPS staging with exact Git SHA verification, security headers, browser CORS and read-only provider canaries. Real account-deletion test only on explicitly disposable staging users.
5. Qualified religious/safeguarding review, local mosque fact approval, privacy/legal retention review, accessibility and community review.
6. Operator's explicit production approval. **Do not launch public AI/accounts before this.**

## PLR interpretation

Baseline v120 PLR **55.5%** was a subjective planning estimate. v121 adds actual static HTTP checks, CI automation, and a reproducible package; **it does not provide a passing HTTPS service-worker installation, successful React build, deployed staging or production assurance**. Therefore do not increase overall PLR solely from these new scripts or tests. Static and full AI product readiness must remain distinct.

## Diagnostic: local browser navigation blocked

In this chat container, Node's HTTP server successfully serves the assets, but sandboxed Chromium navigates to `chrome-error://chromewebdata/` for localhost. This is a browser-environment restriction, not proof that the deployed PWA works or fails. The actual SW test intentionally exits nonzero instead of asserting an imaginary pass. Run it on a normal GitHub-hosted Ubuntu runner before considering the static offline install validated.
