# Zakaria AI

**Project:** A digital companion for Zakaria Masjid and its wider community in Dewsbury, with two connected pillars: Islamic learning and personal Deen development, and verified masjid/community information.

> **Release status (9 December 2026): PRIVATE DEVELOPMENT / NOT APPROVED FOR PUBLIC LAUNCH.**
>
> The current integration candidate is tracked on `integration/launch-readiness-baseline-20261209`, based on the v158 study-progress branch. This is not `main`, not a production deployment, and not a release certification. The launch gate and evidence register is [docs/LAUNCH-READINESS-2026-12-09.md](docs/LAUNCH-READINESS-2026-12-09.md).

## Product scope

The intended community pathways are:
- **Masjid** — verified local information, services and announcements.
- **Islamic Learning** — Qur'an, Hadith, foundational learning and guided study.
- **Tabligh & Da'wah** — source-aware learning and outreach resources.
- **Rida Boys & Rida Girls** — age-appropriate learning and community pathways.
- **Community** — useful, verified information for the wider local community.

The React application contains seven primary destinations and a wider set of learning, Deen-practice, student-study, community and source-review experiences. The Student Study Hub includes Hifz, Alimiyyah, Sanatayn and Foundations tracks. Study checkmarks are self-reported practice indicators, not grades, attendance, memorisation verification or religious outcomes.

## Trust and safety rules

- Never invent Qur'an or Hadith wording, references, authenticity grades, scholarly consensus or religious rulings.
- Distinguish verified Zakaria-specific facts from general Islamic information.
- Never invent local prayer times, Jumu'ah details, programmes, contacts, announcements or services.
- Do not claim mosque endorsement, official status or scholar approval without explicit evidence and permission.
- The product is not an Imam, Mufti or substitute for a qualified scholar.
- Escalate questions requiring a fatwa, personal religious judgement, safeguarding intervention or urgent human support.
- Treat AI-provider connectivity, source retrieval and response quality as separate release gates; a successful frontend build does not certify Islamic accuracy.

## Current development and verification

The active development history is distributed across draft pull requests. The v158 study-progress branch includes the v157 app baseline and its preceding product-recovery work; PR #50 adds the portable study-progress backup/restore change on top of the database-recovery branch. Related security PRs #47–#49 are siblings on that same recovery base, not automatically included in PR #50. PR #21 and the RC101–RC125 feature chain are separate lineages and must be reconciled deliberately rather than merged by name or version number.

The main branch README is retained as historical prototype documentation. It is not a reliable representation of the newest development branch. No draft PR is treated as merged or released merely because its branch exists.

### Useful commands

Use Node.js 22.12+ (22.x), 24.x or a supported newer LTS compatible with the lockfile.

```bash
npm ci
npm run doctor
npm run verify:local
npm test
npm run typecheck
npm run build
npm run verify:dist
npm run smoke:browser
npm run verify:release
```

- `npm run doctor` reports local prerequisites without installing packages or contacting services.
- `npm run verify:local` runs dependency-free offline, syntax and secret-hygiene checks.
- `npm run verify:release` runs offline gates first, then the full Vitest/typecheck/build/distribution gates if the required dependencies are installed. A blocked result is not a pass.
- Run the real browser checks against the compiled build; source-only assertions are not a substitute.

## Before any launch

The application must pass the evidence-based release gates in [the launch-readiness register](docs/LAUNCH-READINESS-2026-12-09.md). Public launch additionally requires qualified Islamic-content review, safeguarding/privacy review, verified local information, any necessary Zakaria Masjid permission, operational support and explicit owner approval.

**Do not deploy this development branch to production or use it with real community/member data.**
