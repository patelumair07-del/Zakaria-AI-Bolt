# Share and install the offline website v118

This page explains the **independent offline static prototype**, not the full AI chatbot.

1. Download `Zakaria-AI-Website-v118-INSTALLABLE-PWA.zip` and visit https://app.netlify.com/drop in a browser. Upload the ZIP or extracted folder. Publishing is an action you perform and control.
2. Open the HTTPS site Netlify gives you. Use `Check offline readiness` — it verifies four static assets plus active SW control. If it says to reload, reload once while online and check again.
3. Turn on Airplane mode and reload; then turn internet back on, and use browser Install or Add to Home Screen where supported. Installation behaviour varies by device/browser.
4. From the developer ZIP run `node scripts/check-v118-deployed-static-site.mjs https://your-site-host/` to verify served static file versions and warn on missing security headers. The check makes five public, read-only requests.
5. Only after real browser success should you say this *static preview* works offline. Do not enable a live chat or account sign-in until the separate React/Supabase/Groq staging gates and scholarly/content reviews pass.

For a no-hosting alternative, download `Zakaria-AI-Website-v118.html`, save it, and open directly in a browser. It works offline but cannot install a service worker through `file://`.

**Important:** Netlify/Cloudflare Pages support `_headers`; another host may ignore it. Ask host admins for equivalent CSP and security headers. Do not deploy secrets, users' notes, or development credentials in the static directory.
