# v77 production host and staged-release gates

This source is **not** deploy-approved. `public/_headers` covers Netlify and Cloudflare Pages. `vercel.json` covers Vercel; each must be tested against the real HTTP response after deployment. Other hosting platforms need equivalent separately reviewed rules.

- Root HTML uses `Cache-Control: no-store` and a restrictive `Content-Security-Policy`. Hashed `/assets/*` can be cached; icons and the public manifest have limited caching. Authentication and chat data are never static assets.
- The CSP is deliberately strict about JavaScript. If a later feature requires new browser destinations, review them individually; do not add `script-src 'unsafe-inline'` or unrestricted `connect-src` just to silence console errors. `connect-src` currently permits same-origin and hosted Supabase subdomains. A custom Supabase domain must be explicitly added before deployment.
- Run `npm ci` from the **committed** lockfile in a network-enabled CI runner. `npm run build`, `npm test`, and the real Chromium smoke must all pass. This environment could not install dependencies. Only use the bundled demo for design reviews, never as compiled React proof.
- Once there is a real **non-production HTTPS staging host**, set `ZAKARIA_STAGING_URL=https://your-staging-host.example/` locally or pass its URL to GitHub Actions workflow dispatch. Run `npm run verify:staging`. The checker refuses absent/untrusted URLs; a pass checks hosted compiled HTML and response headers only, not the chatbot, database or trustworthiness of prayer times.
- Independently run `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1 bash scripts/test-postgres-migrations.sh` only against a clearly disposable local PostgreSQL database, not a live or remote database. The runner guards against accidentally targeting remote hosts, but is destructive and must not be pointed at real accounts.
- Do not enable `ZAKARIA_TRUST_PROXY_IP_HEADERS=true` until the deployed edge gateway is confirmed to overwrite forwarding headers and spoofing attempts fail. Without verified headers the chat fails closed by design.
- Disable public sign-ups at the **Supabase Auth service** until a complete reviewed age/safeguarding and consent process exists. The existing client-side under-13 check can be bypassed by direct API calls; a client check is not a server-side protection. Public registration is a **launch blocker** until resolved.
- Only trustees/approved mosque representatives may approve mosque-specific facts, and qualified religious reviewers must approve relevant Islamic safety/source content. Do not claim affiliation or live-time accuracy before independent signoff.

### What the test evidence does NOT establish

Offline pass counts include generated numeric property matrices and do not verify millions of independent Qur'an translations or rulings. Local HTTP checks establish only the request/response logic exercised. The real browser-policy test failed to access localhost due to administrator networking policy; it is not a negative finding against the CSP. No production host, Supabase, database, Groq account or mosque authority has been accessed or changed by this handoff.
