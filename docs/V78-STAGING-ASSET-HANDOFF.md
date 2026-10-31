# v78 staging gate handoff

`npm run verify:staging` now checks the **actual compiled JavaScript and CSS responses**, not just the HTML shell. The release fails when the hosting CDN rewrites missing asset paths to a fallback HTML page or emits the wrong MIME/caching policy. It also rejects empty, truncated, oversized, off-origin, unversioned, or unexpectedly redirected assets.

Example staging verification on an approved, controlled HTTPS site:

```bash
npm ci
npm run build
npm test
npm run smoke:browser
ZAKARIA_STAGING_URL=https://your-controlled-staging.example/ npm run verify:staging
```

All commands must be executed and checked on an environment with dependencies, Chromium and a deployed staging host. Running the staging checker with no URL returns **BLOCKED**, and deliberately does not count as a passed deployment. Only the public root URL may be supplied; it does not accept secrets, query parameters, paths or credentials.

This release's actual environment did **not** have a complete package installation, deployed host, PostgreSQL or Supabase integration. Offline source checks and local HTTP tests do not substitute for them. Keep public signup disabled until server-side minor protections and guardian consent are approved; keep mosque announcements and separate Friday prayer times unverified unless independently confirmed by the mosque.
