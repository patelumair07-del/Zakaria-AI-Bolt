# Zakaria AI v119 — Own domain + home-screen app launch checklist

## Honest status
The public website/domain has **not** been registered or deployed by this release. This is an **independent, not-officially-endorsed offline preview** with no live AI chat, sign-in or mosque feeds. Please do not collect real profiles, personal data, or publish the full React backend until the production gates pass.

## One domain for both website and installed app
Choose one registered domain and make it the **canonical primary origin**, for example `https://YOUR-REGISTERED-DOMAIN/` (placeholder, *not a domain we own*). The installed PWA opens on that SAME HTTPS origin and is not a separate domain or native Android/iOS binary. Optional `www` should redirect to the primary origin. A future connected chatbot may be hosted at `app.YOUR-REGISTERED-DOMAIN`, but that is a **different origin** and should be installed separately if used as a PWA.

**Name ideas (not checked for availability, ownership or trademarks):** `zakariaai.uk`, `zakariacompanion.uk`, `deencompanion.uk`. The brand resembles a real mosque name, so obtain permission before implying an official relationship. Verify ownership and price directly with the registrar. Purchase in your own account with automatic-renewal and registrar 2FA.

## Minimal deployment on Netlify Drop
1. Extract `Zakaria-AI-Website-v119-INSTALLABLE-PWA.zip` and ensure `index.html`, `sw.js`, `manifest.webmanifest`, `_headers`, `icons/`, and `release-fingerprints.json` are at the site root.
2. Visit https://app.netlify.com/drop and upload the extracted **folder** or the ZIP in the supported upload UI. Use your own Netlify account to keep control of the deployment. Do **not** upload the complete developer ZIP as a public static site.
3. Open the provided `*.netlify.app` HTTPS address. Confirm the seven pages, theme, offline readiness, and independent-project warning.
4. Buy your chosen domain in your own registrar account; Netlify **Domain management > Add a domain**. Follow the **site-specific** nameserver/A/CNAME/TXT values it gives you. Don't guess DNS values from other projects.
5. Set the primary domain and redirect the alternate `www` origin to it. Verify valid HTTPS and that the service worker is same-origin. Avoid installing the app from the temporary Netlify subdomain if you intend to use the custom domain later: browser app identity is origin-based.
6. On a network-connected computer, run from the complete developer project: `node scripts/check-v119-domain-deployment.mjs https://YOUR-REGISTERED-DOMAIN/` (read-only; requires real HTTPS). The verifier compares actual hosted bytes against this release's local SHA-256 fingerprints and checks safety headers; it does not certify ownership or native-app installation.
7. In Chrome/Android use the browser menu **Install app / Add to Home screen**, and test Airplane mode, restart, desktop keyboard and a phone. Do not assume a passing mocked test is a real install.

## Release gates before enabling the real AI chatbot
- Successful locked `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and compiled browser tests on a network-connected runner.
- Disposable PostgreSQL migrations and RLS isolation tests; deployed Supabase Auth, deletion and recent-sign-in validation; server-managed provider keys and HTTPS CORS.
- Verified knowledge records, qualified Islamic-content review, privacy/children review, human moderation and consented mosque branding.
- Keep `noindex,nofollow` until public text and provenance have been reviewed. A public Netlify link is still a real public website even if marked noindex.

## Domain registrar and app-store distinctions
Registering a domain needs the domain owner's explicit action and (usually) payment; attaching it needs control over DNS and hosting. This ZIP does not create or reserve a domain. Installing the PWA does **not** create an `.apk`, Google Play listing or Apple App Store app. These require their own developer accounts and additional review. Domain renewals/HTTPS certificate status should be monitored by the operator.

References: https://docs.netlify.com/start/quickstarts/netlify-drop-quickstart/ , https://docs.netlify.com/manage/domains/manage-domains/assign-a-domain-to-your-site-app/ , https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id .
