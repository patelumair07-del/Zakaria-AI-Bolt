# Zakaria AI v117 — Installable offline edition and simpler downloads

**Canonical source:** v116 → v117. The seven top-level pages and the original Zakaria-style forest-green/cream/gold design are preserved. The product remains an independent project, not an officially endorsed mosque service.

## Real changes

1. **Downloadable standalone:** `downloadable-website/index.html` v117 is fully self-contained and can be opened without internet or any development environment. It includes temporary private reflections, seven-step checklist and question preparation. No AI/chat backend, live prayer times, sign-in, or auto-save is present.
2. **Static installable PWA:** new `installable-website/` with `index.html`, `manifest.webmanifest`, `sw.js`, `README.md`, and two branded icons. When hosted on a genuine HTTPS site (or localhost for development), eligible browsers can offer **Add to Home Screen** and the service worker can cache the public static shell for offline navigation. **Opening the ZIP via `file://` does not install a PWA.** The PWA has not been published to any web domain during this turn.
3. **Deliberate privacy policy:** no localStorage, automatic reflection saving or provider calls in either standalone. PWA service worker caches exactly four public static files—not user text, cookies, tokens, API requests or private notes. Form state is cleared on page exit/restore; explicit `.txt` exports are unencrypted.
4. **Tests:** `smoke:v117-installable`, `smoke:v117-pwa-worker` added to `verify:offline`; 29 source/manifest checks and 19 mocked service-worker lifecycle tests. The v116 structural test's fixed title was updated for the version change. Two unrelated expected-count entries were restored after a regression identified accidental edits.

## Verification actually performed

- **277/277 offline suites; 105,005,720/105,005,720 assertions** (including procedurally repeated stress cases). This is NOT a full React, database, or live provider test.
- **29/29 PWA contract checks; 19/19 mocked worker event checks.** They verify source policy and simulated caching, not real browser offline installation.
- **20/20** actual Chromium interactions with standalone HTML (HTML injected into browser), and **13/13** actual Chromium interactions with PWA HTML injected into browser. Screenshots were captured from the injected preview.
- Browser navigation to `http://127.0.0.1` was **blocked by environment administrator policy**: `net::ERR_BLOCKED_BY_ADMINISTRATOR`. Therefore **no real service worker registration, PWA installation, network-offline reload, or HTTPS browser test was completed**. These are mandatory manual staging checks.
- 154 TypeScript/TSX files passed syntax scanning, heuristic secret scan passed, 18/18 release-config checks passed.
- `npm ci --offline` failed `ENOTCACHED yallist@3.1.1`; real React/Vite production build and typecheck **not verified**.
- No live Supabase database, Groq provider, mosque data or independent doctrinal review completed. No public HTTPS site URL created.

## Downloads

- `/mnt/data/Zakaria-AI-Website-v117.html` (single HTML)
- `/mnt/data/Zakaria-AI-Website-v117-OFFLINE.zip` (single HTML + README)
- `/mnt/data/Zakaria-AI-Website-v117-INSTALLABLE-PWA.zip` (6-file deployable static PWA)
- `/mnt/data/Zakaria-AI-v117-COMPLETE-SOURCE.zip` (canonical developer source, tests and offline website packages)

### How to get a public web link

Upload **the contents** of `Zakaria-AI-Website-v117-INSTALLABLE-PWA.zip` to a static HTTPS host. `index.html`, `sw.js`, and `manifest.webmanifest` must be at the same site path and `icons/` kept intact. Visit the resulting site online once, confirm service-worker registration, turn internet off and test reload, then use Add to Home Screen if the browser offers it. A downloaded ZIP alone is not a public URL. This is a **static offline companion preview**, not the real React/Supabase/Groq chatbot. Host the full app separately after completing build and security verification.

## Planning estimate and blockers

- IP: **98.1%** (+0.1 point, subjective planning estimate).
- PLR: **55.5%** (unchanged; real build, database, provider and deployed-staging gates still missing).
- Not approved for public live-chat launch or handling real account data.

## Next operator

Use `Zakaria-AI-v117-COMPLETE-SOURCE.zip`, never an older fork. Preserve v108+ safeguarding and v110+ database deletion security. Before hosting the PWA, check icon/manifest/service-worker registration in an actual HTTPS environment and confirm offline reload without private data retention. Do not confuse a static PWA deployment with approval to launch the real chatbot.
