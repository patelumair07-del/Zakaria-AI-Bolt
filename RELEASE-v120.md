# Zakaria AI v120 — custom-domain preference and HTTPS sharing

Canonical input: **Zakaria AI v119**, preserving v107+ safeguarding, shared deletion limiter and seven original top-level pages.

- Preferred domain changed to **zakaria.ai** (not registered or verified available). The older zakariaai.uk is not claimed.
- `installable-website/index.html` now has a safe Share website link control for actual HTTPS hosting; query/hash/private text never included.
- Bumped static PWA cache to v120 so installed app updates correctly.
- Added an exact-domain DNS and HTTPS fingerprint verifier with fixture tests; no claims of ownership, registrar purchase or deployment.
- Expanded independent hosting instructions. The static preview has no connected AI, verified live timetable or production Supabase.

Actual React build, live domain, PWA installation and Supabase must be verified separately; offline mocks do not count as launch certification.

## Verification performed 30 October 2026
- Dependency-free offline suite: **282/282 suites, 105,005,871/105,005,871 assertions passed**, including repeated numeric stress fixtures. **This does not imply independently validated religious accuracy.**
- Focused v120 exact-domain fixtures: **35/35 passed**. HTTPS share privacy fixtures: **9/9 passed**.
- Browser-rendered static website interaction checks: **21/21 installable HTML**, **20/20 standalone HTML** (Chrome/Chromium, not a deployed origin).
- Source syntax, handoff secrets and release-config source checks passed. ZIP CRC integrity and five installed assets' SHA-256 matched.
- npm ci --offline **FAILED** with `ENOTCACHED yallist@3.1.1`; therefore actual Vite/TypeScript build, Vitest, connected Groq/Supabase and production browser checks remain **not completed**.
- No live registrar/domain availability result: the direct `.ai` RDAP lookup could not be completed in this environment. Do not claim ownership or publish `https://zakaria.ai` as an operational link.

**Planning estimates:** IP 98.5% (+0.1 percentage point vs v119), PLR 55.5% (unchanged). These are subjective engineering estimates, not certified measurements or acceptance gates.

**Manual next actions:** confirm .ai registration/price and mosque name/logo permissions, purchase domain in user's own account if available, deploy static PWA to a hosting account, configure exact host-provided DNS records, run `node scripts/check-v120-zakaria-domain.mjs https://zakaria.ai/`, test real installation/offline reload, and keep live React backend closed until all launch tests pass.
