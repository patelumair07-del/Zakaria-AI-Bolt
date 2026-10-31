# Zakaria AI v128 — Editorial visual redesign

**Date:** 30 October 2026  
**Canonical base:** v127; do not edit earlier forks.

## Design changes
- New full-height editorial home and seven distinct page mastheads in React, plus matching static HTML and PWA artwork.
- Warm paper-toned reading areas, a Zakaria green/gold palette, serif display hierarchy, geometric/arched illustration in CSS, refined action buttons and navigation.
- Rebalanced learning depth: highlighted first editorial panel + smaller supporting tiles, instead of an undifferentiated repeated grid.
- Visual content and full interactive tools retained on the seven pages: Daily reflection, Your journey, Ask Zakaria AI, Explore, How it works, Community and Start here.
- Existing source-based Islamic caution, source/visitor verification, private reflection, chat privacy and account safeguards retained.
- PWA status information moved below the main content so the first screen shows the site; PWA cache revision v128, fingerprint manifest refreshed.
- Standalone preview file equals the downloadable HTML. Downloadable HTML contains no provider connection and is not a live AI service.

## Evidence, not launch claims
- Offline regression: **290/290 suites, 105,006,212 assertions**. Vast majority of assertions are repeated synthetic tests, not independently audited issues.
- New editorial design source checks: **43/43**.
- Real Chromium on installable *HTML edition*: **29/29 page/navigation/privacy/overflow checks**; standalone HTML: **27/27**.
- Local HTTP public-file checks: **23/23**.
- TypeScript/TSX files syntax transpiled: **157**. Credential-pattern scan: pass; release config: 18/18.
- Actual **React/Vite build not verified**. `npm ci --offline` fails because `yallist@3.1.1` is not cached. This is not proof that the application compiles.
- Actual PWA HTTPS installation/offline reload, Supabase/PostgreSQL live tests, Groq integration, domain registration and religious-content review remain unverified.

## Planning estimates
**IP 99.2%** (was 99.1%: completed redesign + preview parity); **PLR 55.5% unchanged**. Both are internal progress estimates, not audit results.

## Files
- `Zakaria-AI-v128-ALL-IN-ONE.zip`: self-contained HTML, installable PWA folder, complete editable React code.
- `Zakaria-AI-v128-WEBSITE.html`: direct offline file; interactive local tools work, chatbot does not.
- `Zakaria-AI-v128-INSTALLABLE-WEBSITE.zip`: static-hosting folder; PWA requires HTTPS deployment for home-screen install.
- `Zakaria-AI-v128-COMPLETE-SOURCE.zip`: all canonical developer source.
- `Zakaria-AI-v127-to-v128.patch`: code changes.

## How to open
For immediate offline use, download `Zakaria-AI-v128-WEBSITE.html` and open it with a browser. For a hosted static preview, extract the installable website ZIP and upload the **contents** of its folder, not the unfinished React backend, to an HTTPS static host. Never expose Supabase service-role or provider keys to static assets. Review a live, real authentication and deployment setup before user data is collected.

**Ownership note:** The preferred domain `zakaria.ai` has not been confirmed registered, owned, or active. Zakaria AI is an independent project, not an official Zakaria Masjid service or a mufti/scholar.
