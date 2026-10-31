# Zakaria AI v118 — trustworthy PWA readiness and easier HTTPS publishing

**Canonical base: v117.** Maintains all seven top-level pages, original logo and forest/cream/gold styling, v107+ safeguarding fixes, and v110+ deletion-security source. This release improves the independent static offline companion; it **does not** complete the live React application.

## Actual changes

1. `installable-website/index.html` adds **Check offline readiness**. A successful service-worker registration no longer misreports a ready cache. Checks the exact v118 cache name, all four static website files, and an active controlling service worker. Incomplete caches, non-HTTPS opening, and failed registrations show actionable warnings. Privacy drafts still remain only in memory.
2. A manual **Install app** button only appears after `beforeinstallprompt` and never claims installation until `appinstalled` fires. Users can also use their browser menu.
3. `installable-website/sw.js` limits offline navigation fallback to the PWA home/index path, uses the **current versioned cache only**, and never caches personal requests or text. It doesn't serve the cached homepage for arbitrary `/api` or other unknown URL paths.
4. `installable-website/_headers` supplies baseline CSP, anti-framing, privacy-related HTTP headers and no-cache validation for entry/worker/manifest files on hosts supporting `_headers` (e.g. Netlify and Cloudflare Pages). Static preview has `noindex` meta; it is an independent prototype, not an officially endorsed mosque app.
5. `scripts/check-v118-deployed-static-site.mjs` is a **read-only five-file HTTPS staging check**, refusing URLs with userinfo/queries/ports, and flagging absent recommended host headers. Run once a staging URL exists; it has **not** been run against a real hosted Zakaria AI site.
6. Added 29 executable simulated PWA readiness checks and 31 static hosting / validator checks. Chromium check specifically exercises installable-page navigation and its truthful unsupported state. Existing offline HTML remains directly downloadable without hosting.

## Verification conducted

- Complete dependency-free suite: **279/279 suites; 105,005,780/105,005,780 assertions** (includes procedurally repeated synthetic stress checks, **not** 105 million independent or scholarly validations).
- New v118 focused checks: **29/29 PWA readiness mocks + 31/31 hosting policy/validator checks**. Inherited 39/39 downloadable, 29/29 installation contract, 19/19 SW lifecycle checks passed.
- **Real Chromium HTML interaction checks**: 21/21 installable preview and 20/20 single-file edition passed using an injected offline HTML document. This is **not a real HTTPS PWA install, service-worker activation or offline-reload test**.
- Source syntax scan: 154 TypeScript/TSX files, no syntax diagnostics; secret-pattern scan passed; release configuration 18/18 passed.
- `npm ci --offline` **FAILED**: missing cached `yallist@3.1.1`; therefore React typecheck, build and compiled app browser checks remain **UNVERIFIED**. No disposable PostgreSQL execution, deployed Supabase/Groq, expert Islamic review or public deployment done.

## How to get a working public preview URL

Use `Zakaria-AI-Website-v118-INSTALLABLE-PWA.zip`, NOT the full source ZIP. At https://app.netlify.com/drop, upload the ZIP or extracted site folder. Netlify Drop can generate a public HTTPS address (you must perform and authorise publishing). Visit it online, select **Check offline readiness**, reload once if instructed, then test Airplane-mode reload and browser installation. From the developer source, run:

```sh
node scripts/check-v118-deployed-static-site.mjs https://<your-static-site-host>/
```

The checker verifies public static content and recommended security headers, not installation. Do **not** put live database/provider keys or users' personal data into the static preview. The offline edition has no real AI backend, sign-in or live mosque notices.

## Handoff and planning estimates

- **IP: 98.2%** (+0.1 pp subjective implementation estimate; full React launch readiness not implied).
- **PLR: 55.5% unchanged** (real deployment / full build / database checks missing).
- Canonical next base: **Zakaria-AI-v118-COMPLETE-SOURCE.zip**. Preserve all prior v108+ and v110+ safeguards and seven primary pages. Do not rebuild from a parallel fork.
