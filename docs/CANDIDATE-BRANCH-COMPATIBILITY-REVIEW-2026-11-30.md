# Candidate branch compatibility review — 30 November 2026

## Why this review exists

The repository currently contains two distinct draft development lines. They should not be silently substituted for one another.

## PR #20 — original seven-page candidate

- Branch: `zakaria-v158-privacy-navigation-release-qa`
- Head: `4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85`
- 856 tracked Git blobs in its tested CI merge tree (915 tree entries including directories).
- Seven primary pages and the broad feature navigation, with 24 destination identities.
- 39 shared source-linked records: Zakaria 12, Community 7, Rida 4, Tabligh 16.
- Separate exact Qur'an/Hadith reference retrieval and seven daily reflection entries.
- PR #20 remains open, draft and unmerged. Its tested CI merge artifact is available as a local preview, but live production services are not certified.

## PR #41 — newer RC121–RC125 branch line

- Branch: `feature/governed-chat-answer-routing`
- Head: `1823bda6d19a9b170fee756253deb0491a128f0a`
- 436 tracked Git blobs in its tree (515 entries including directories).
- Uses the RC32 React Router/legacy destination registry and RC103–RC114 route lineage, rather than PR #20's native `full-tabs.ts` navigation.
- PR #41's own README calls it an RC114 candidate and says none of its 24 legacy destination identities is parity-certified.
- Its source modules for all eight knowledge categories are empty. PR #41's policy therefore deliberately holds source-sensitive questions rather than generating answers without reviewed evidence.
- The RC121–RC125 work contains useful ideas: broad community intent hints, script-aware language hints, whole-community home copy, context transparency and source-sensitive answer gating.

## Decision

Keep PR #20 as the recoverable original seven-page product baseline. Do not replace it with PR #41 or merge the two draft chains automatically.

Port later improvements selectively only after comparing:
1. page and route parity;
2. existing source-linked records and retrieval behaviour;
3. account, storage and session compatibility;
4. chat consent, provider and safety boundaries;
5. course and community feature preservation;
6. full tests and browser evidence.

In particular, the RC125 source gate is a useful safety concept, but it must be adapted to PR #20's existing 39 local source records and exact-reference lookups rather than copied in a way that blocks all useful source-backed community answers.

## Immediate development status

The recovery branch now adds a public Community Updates provenance display to PR #20's source line. It shows the stored source label, safe HTTPS link and recorded source-check time, while explicitly avoiding any claim that a moderation record proves truth or mosque endorsement. The focused Node smoke suite passed 21/21 assertions. Full Vitest, TypeScript, build and browser tests remain pending.

No merge, deployment, production setting, database, billing or provider change was made.
