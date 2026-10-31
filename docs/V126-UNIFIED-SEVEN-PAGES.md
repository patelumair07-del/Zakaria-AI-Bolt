# Zakaria AI v126 — one editorial source, three distribution forms

**Status:** independently authored educational prototype. Not the official Zakaria Masjid website, a scholar or a live deployment. `zakaria.ai` is a preferred, **unverified/unregistered** domain name and must not be presented as active.

## What "combine" means

- **Full React application:** the canonical project, with all existing connected features, optional authentication, provider and Supabase code, plus the new substantive page sections. This edition is **not compiled or deployed** in the current sandbox.
- **Single-file offline website:** open `index.html` without installing dependencies. Seven full pages, temporary reflection drafts, seven-step planner, question preparation, mobile menu and theme switch. No actual AI answers, account or live timetable.
- **Installable static PWA:** exactly the same complete editorial content and offline tools, with install metadata, icons, safe service-worker caching and a hosting-ready file set. HTTPS hosting and an on-device install/offline reload **must still be tested**.
- **Legacy preview:** now identical to the single-file offline edition rather than a stale fourth copy.

All seven substantial learning sections (cards, checkpoints and FAQs) come from **`src/data/seven-page-depth.json`**. React renders that JSON through `src/components/SevenPageDepth.tsx`. The generated offline and PWA HTML are updated by `npm run sync:seven-pages` (or `node scripts/sync-v126-seven-pages.mjs`), which also refreshes the release-fingerprint hashes and the historical preview. Never hand-edit the generated shared sections separately.

## The seven pages

1. **Daily reflection:** live React reflection tools + offline private editor; new source-check pathway, small learning steps, three-point checklist and FAQs.
2. **Your journey:** original seven-day planner + topic selection, realistic learning rhythm and progress-privacy explanations.
3. **Ask Zakaria AI:** original live-capable React chat + offline question builder; how to ask a source-led question, recognise uncertainty and consult a qualified scholar.
4. **Explore:** original full React feature directory + clear offline learning route collections.
5. **How it works:** disclosure of online/offline differences, source limitations, privacy and independent status.
6. **Community:** existing official contact links + practical visit and notice-source verification without unconfirmed facilities or times.
7. **Start here:** existing five starter routes + additional guided paths and preparation checks.

## Local developer checks

```sh
npm run sync:seven-pages
npm run smoke:v126-unified-pages
npm run smoke:v116-browser
npm run smoke:v118-installable-chromium
npm run verify:offline
npm run syntax:scan
npm run scan:secrets
npm run verify:release-config
```

The source-level and standalone Chromium tests do not prove a successful production React build, live AI integration or real PWA installation. Do not claim these passed until their actual tools succeed. `npm ci --offline` currently fails due to uncached `yallist@3.1.1` in this environment.

## Privacy / content safety

The static editions do not fetch or persist personal drafts; in-memory text is cleared on exit/reload. Explicit `.txt` exports are **unencrypted**. Live backend functionality is separate and needs deployment, privacy/security review, independent Islamic-content review, and dated official-source checks. No mosque endorsement, current jamaat time, accessibility or parking availability is inferred.
