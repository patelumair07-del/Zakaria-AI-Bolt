# Zakaria AI v153 — restored React versioning, original scope inventory

This is **v153 of the private React/GitHub project**, stacked on the v152 draft branch. The prior standalone v1–v7 offline web previews are a separate numbering line; they have not been merged into or replaced this React project.

## Changes made
- Add a searchable **100-requirement original-vision register** with ten categories in Explore (behind optional disclosure so the site remains simple).
- Keep separate statuses **related-page link**, **official source link** and **planned/not built**; never label 100 features as implemented. The first status only indicates an existing React page may be relevant.
- The registered scope includes original seven pages, Rida Boys/Girls/Nursery, Zakaria Masjid, independent Islamic-only chat, dawah & tabligh, verified timetable, community and education services, Hifz/Alimiyyah/Sanatayn, privacy, account and notification roadmaps, and release safety.
- Preserve homepage's three simple actions and existing 24 registered routes.
- Add two **visible IP and LPR placeholder bars on Home**, explicitly 'Not measured' because the project owner did not confirm definitions/formulas. No invented percentages, and no student merit ranking.
- Preserve existing course progress controls, privacy opt-in, source references, and all v149–v152 components.
- Fix inherited offline-suite expected count for v152 (v151 check suite changed 46→47 assertions). Add v153 source tests to the aggregate.
- Source documents: PROJECT_VISION_100.json + this RELEASE file. Maintain this inventory when implementing future capabilities.

## Verified Supabase state at 2026-10-31
Project xuibdmkeuuildziobylk ACTIVE_HEALTHY, ten public-schema tables with RLS enabled, two active JWT-verifying staging Edge Functions. Chat staging currently hardcodes an empty provider key, so open-ended provider-backed responses are **not** live. No schema, rows, auth settings, secrets or Edge Functions were changed. Security advisors identified three RLS-enabled internal guard tables with no browser policies (informational; appropriate to audit before change) and unused indexes. Avoid 'fixing' no-policy guards by opening them to the client.

## Release boundaries
- No feature from standalone v7 is falsely claimed migrated into React.
- No prod deploy, preview deploy, paid Groq call, Supabase migration, schema rewrite, RLS change, or merge.
- A single batched GitHub PR triggers one CI cycle instead of per-file PR updates; full app tests and Chromium are not substituted by local module checks.
- 100 tracked requirements != 100 shipped features. Discuss and prioritise unfinished integrations before enabling them.
