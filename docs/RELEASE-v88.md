# Zakaria AI v88 — developer and reviewer handoff

**What changed:** `supabase/functions/zakaria-ai-chat/index.ts`, `_shared/quran-reference.ts`, new `_shared/quran-answer-integrity.ts`, new v88 offline and mocked-Edge tests, `scripts/verify-offline.mjs`, `src/data/pathways.ts`, `src/components/ChatSection.tsx`, and v88 documentation.

## Local QA commands

```sh
node --experimental-strip-types scripts/smoke-v88-quran-answer-integrity.mjs
node --experimental-strip-types scripts/smoke-v88-mocked-edge-routing.mjs
node scripts/verify-offline.mjs
node scripts/syntax-scan.mjs
node scripts/scan-handoff-secrets.mjs
```

## Staging QA — still required

Once `npm ci` and deployment work, verify with real live accounts, a live vetted Qur'an source and a real configured provider:

- `Show me Qur'an 2:255` → matching English translation and exact edition/source; no generative rewriting.
- `Quote ayah 255 of Surah 2` → identical reference and text path.
- `Surah 2 verse 999` → fixed invalid-reference answer, no model call.
- `2:255 and 3:18` → one-at-a-time clarification, no misleading mixed-source reply.
- `Recite 2:255` → clear unsupported-source response, no invented Arabic/audio.
- `Explain 2:255` → controlled interpretive response from configured model, with retrieved reference metadata and citation safety; do not present interpretation as verified tafsir.
- Simulate Qur'an upstream timeout → source lookup failure, no generation from memory.
- Simulate an invented quoted Qur'an passage → entire draft replaced; Source & Trust Check explains the fallback.
- Source URL domain/edition mismatches, old saved chats and imported source metadata must never acquire false verification status.
- Review logging, privacy, age routing, mosque data freshness, RLS, retention and reviewer queue permissions.

**Do not make public-launch claims until these gates and qualified human reviews pass.**
