## v124 refinements (offline static preview, not live AI)

- Private reflection templates ask before replacing existing notes.
- Prepared Islamic learning questions become invalid and non-downloadable after edits or category changes.
- Keyboard users get a working skip link, mobile-menu Escape, route-title focus and reduced-motion support.
- Offline cache revision `zakaria-static-offline-v124` forces fresh public assets; personal writing is never cached.
- Urdu is clearly identified as unavailable in this standalone preview.
- No mosque endorsement, working AI provider, accounts, prayer timetable or live community data is claimed.

# Zakaria AI v120 — installable offline website (static PWA)

This is **not** the full AI-powered React website. It is a downloadable, independent, seven-page offline learning tool with private text editing and a study checklist.

## Install on a phone (after HTTPS hosting)
1. Upload **all files and the `icons/` folder** from this distribution to a static HTTPS website (e.g. Netlify Drop or GitHub Pages). The `index.html`, `manifest.webmanifest`, and `sw.js` files must be in the same directory.
2. Open the HTTPS address once while online to load the website and install the offline cache.
3. On Android Chrome, use the browser menu and choose **Install app** or **Add to Home screen**, if offered. Other browser/platform behaviour varies.
4. Open the installed app offline. Your reflections and question drafts remain **temporary**, not stored or backed up. They are cleared when you leave or reload. Explicit `.txt` exports are **not encrypted**.

**Do not open this ZIP directly in your browser to install the PWA:** Service workers are not available on `file://` pages. If you only need to open the site without any hosting, use the separate single-file v120 offline website ZIP.

## Security and scope
- Service worker caches only this site's four static assets; no external requests, personal inputs, API responses, browser storage, or account data.
- Content Security Policy restricts network requests and workers to the same host. No live AI chat, mosque notices, official timetable, or Supabase account functionality.
- The official Zakaria Masjid website is a separate external site. This independent project is not endorsed by the mosque.
- To verify offline use, first visit via HTTPS (or localhost for testing), wait for the installation message, then turn off your internet and reload.
- Updating the files while offline is impossible; revisit the HTTPS site online when a new version is published.
- A public HTTPS link is **not** created merely by downloading this ZIP; an actual hosting upload is required.

## How to tell when offline support really works (v120)

Registration is not proof that the static files are cached. On the HTTPS site, wait for the status banner, choose **Check offline readiness** and only trust the **Offline-ready** state. It checks all four public static files and that the browser service worker controls the page. Then turn on Airplane mode and reload to verify on the actual device. The on-page **Install app** button only appears when the browser offers an install prompt; the browser menu may also offer Add to Home Screen.

The `_headers` file applies recommended security headers and no-cache instructions on static hosts that support that file format (for example, Netlify and Cloudflare Pages). Other hosts ignore it; configure equivalent headers on those hosts. No keys, passwords, API endpoints or private logs are included in this ZIP. The offline fallback is limited to the static home page, not unknown `/api` or private routes.

**Never interpret the standalone PWA as live Zakaria AI**: it contains no AI provider, login, verified live timetable, or officially approved mosque notices.

## Publish a shareable HTTPS preview (manual step)

1. Extract `Zakaria-AI-Website-v120-INSTALLABLE-PWA.zip` to a folder. Ensure `index.html`, `sw.js`, `manifest.webmanifest`, `_headers` and `icons/` are together at the top level.
2. Open [Netlify Drop](https://app.netlify.com/drop) and upload the extracted folder (or the ZIP if the upload page accepts it). Netlify creates a public HTTPS URL; you decide whether to publish the independent static preview.
3. Visit the published URL. Use the **Check offline readiness** button. Reload once if prompted, then enable Airplane mode and reload again to actually verify offline use. Check your browser's Install / Add to Home Screen option.
4. Run `node scripts/check-v120-deployed-static-site.mjs https://your-site.example/` against the hosted preview from the *developer source* to verify five files and recommended HTTP headers. This checks hosted static assets only: it cannot establish PWA installation or validate a live AI backend.

If your host ignores `_headers`, configure equivalent security headers there. **Do not upload the full developer source or real Supabase keys to the static hosting project.** The offline PWA is separate from the not-yet-verified live React chatbot.

## v120 recommended domain: zakaria.ai (not owned yet)
The preferred domain is `zakaria.ai` if a registrar confirms it can be registered and the project owner buys it. Do **not** share `https://zakaria.ai/` as a live project link until registration, DNS and deployment have been verified. The separate `scripts/check-v120-zakaria-domain.mjs` checks this precise origin and public asset hashes; it is not ownership proof. The new **Share website link** button only shares the current actual HTTPS origin and excludes questions, reflections, search strings and hashes.

## v132 reviewed website additions (30 October 2026)

- Explore now includes a five-step **private source-review workspace**: identify a reference/claim, tick only checks you personally completed, write optional notes and explicitly export an unencrypted `.txt` review. It does not retrieve, authenticate or grade religious sources. Prepared export is invalidated after editing and private fields are cleared on page exit/BFCache restore.
- Page mastheads now provide **page-specific destinations** rather than linking users to the page already shown. Explore has a direct, keyboard-friendly jump to the checklist, with a sticky-header offset.
- Distinct forest/gold hero treatments, improved card and dark-input contrast and better mobile spacing have been verified in a standalone Chromium preview. The live React app remains uncompiled/unverified in this release.
- Public service-worker cache is `zakaria-static-offline-v132` and the package SHA-256 fingerprints are rebuilt for the reviewed HTML and worker bytes. Nothing private is cached.
