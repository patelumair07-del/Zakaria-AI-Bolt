# Zakaria AI v77 — change log

Source: v76 full ZIP. This update does not claim a hosted deployment.

- Added pure, bounded stored-session parser and wired it into session store/restore (`src/features/session-storage-validation.ts`, `src/features/account-api.ts`).
- Added public-host security headers for Netlify/Cloudflare and Vercel, with carefully scoped fingerprinted-asset caching (`public/_headers`, `vercel.json`).
- Added fail-closed real staging URL / compiled HTML / response-header verification (`scripts/check-staging-release.mjs`).
- Added tests for local HTTP host headers, staged release gate, session storage, and account deletion privacy (`scripts/smoke-v77-*.mjs`).
- Account-deletion Edge responses now include no-store, nosniff, and UTF-8 JSON headers.
- Fixed GitHub CI TypeScript syntax-scanner order so dependency-free checks run before installation and the syntax scanner runs after TypeScript is installed. Added optional staging dispatch input.
- Removed stale `.tsbuildinfo` incremental state and excluded it from future packages.
- See `PROJECT-PROGRESS-v77.md` for exact evidence and explicitly blocked release gates.
