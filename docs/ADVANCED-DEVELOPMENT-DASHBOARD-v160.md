# Zakaria AI v160 — internal engineering command centre

**Purpose:** Give the project owner advanced, reproducible progress bars, graphs, and release-gate evidence without exposing internal software metrics on the public-facing Islamic website. This is an internal developer artifact, **not a release certificate**.

## One-command generator

Run `npm run stats:advanced -- --write` from the repository root (Node.js 22 or 24). It reads local code and writes:

- `artifacts/zakaria-advanced-dashboard-v160.html` — standalone, self-contained, responsive dashboard with donut graph, stacked category bars, proposal distribution bars, release gates, and inventory cards.
- `artifacts/zakaria-advanced-stats-v160.json` — structured, reproducible non-personal measurements for future dashboards.
- `artifacts/zakaria-advanced-stats-v160.md` — command-line and document-friendly progress bars and per-category counts.

The GitHub `Zakaria AI CI` workflow generates and archives these files for **14 days** under `zakaria-internal-engineering-dashboard-v160`. The dashboard is not imported into `src/`, `public/`, `dist/`, or the published website.

## Counts that are genuinely measurable

| Measurement | Value at initial v160 scope baseline | How measured | What it **does not** prove |
| --- | ---: | --- | --- |
| Original tracked items | 100 | `PROJECT_VISION_100.json` | 100 delivered capabilities |
| Linked to a related page | 71 | Original register `linked-page` status | The associated feature is complete |
| Official source links | 6 | Original register `official-source` | Mosque approval or live data integration |
| Still planned | 23 | Original register `planned` | A coding bug or unfinished page specifically |
| Extended proposal entries | 120 | `PROJECT_VISION_220.json` | Any proposal has shipped |
| Primary page identifiers | 7 | `MAIN_PAGES` in React navigation | Production routing and approval |
| Independent course IDs | 4 | `STUDY_PROGRESS_TRACKS` | Verified student grades or outcomes |
| Optional Boolean checkboxes | 12 | Four tracks times three | Student progress completion |
| Category plots | 10 original + 10 proposal | Registers grouped by category | Accepted feature audit |
| Engineering inventory | Dynamic | On-disk files in `src`, `scripts`, migrations, `docs`, workflows | Source quality or deployment |

### Category-level original requirements

| Category | Linked page | Official link | Planned |
| --- | ---: | ---: | ---: |
| Original pages | 9 | 0 | 1 |
| AI conversations | 10 | 0 | 0 |
| Sources and worship | 10 | 0 | 0 |
| Student courses | 10 | 0 | 0 |
| Zakaria education | 0 | 6 | 4 |
| Zakaria Masjid | 5 | 0 | 5 |
| Community and outreach | 10 | 0 | 0 |
| Daily practice | 7 | 0 | 3 |
| Privacy and accounts | 8 | 0 | 2 |
| Roadmap and QA | 2 | 0 | 8 |

**Do not use the above as implementation percentages.** Individual features need acceptance tests and review evidence to qualify as delivered.

## Separate IP and LPR

**IP — Implementation Progress:** No defensible overall percentage until each feature has an implementation status, acceptance test, verified evidence, and review. Historical subjective figures such as 99.2% are not objective.

**LPR — Production Launch Readiness:** No defensible overall percentage until staging, source verification, privacy, safeguarding, official content review and owner signoff are documented.

**Release milestone checklist:** At the historical verified commit `b199098781c2b726f631296d636b52976959aa7e`, real compiled app tests and real Chromium rendering were demonstrated. This establishes 2 of 6 defined **release milestones** for that baseline. The other four remain pending/unverified: live disposable Supabase Auth/account isolation, full private HTTPS staging, qualified Islamic/safeguarding/masjid approval, and explicit owner approval. **2/6 is not an LPR score.**

Evidence:
- General CI: https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/42029141015
- Real React Node 22/24: https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/42029141025 (Node 24 Chromium passed on retry after an infrastructure timeout).

## Safe boundaries

The generated HTML has an inline-only stylesheet, no external libraries or CDN, no network requests, no cookies, no JavaScript and no student data. It uses semantic text labels for bars and an explicit `noindex,nofollow` robots directive. GitHub artifact availability is **not** private access control; do not include sensitive committee, account or customer information.

The v160 regression suite `scripts/smoke-v160-stats-dashboard.mjs` checks source-derived category totals, progress calculations, release-gate wording, output structure and absence of private storage keys or third-party scripts. The existing full CI still checks Vitest, TypeScript, Vite and browser in addition to these source-truth guards.

**Next analytics enhancements:** Only after the needed CI artifacts are present and trustworthy, add build-history trend graphs keyed by exact commit and test run; later, individually audited feature-acceptance counts. Never fabricate trend history or user usage numbers.
