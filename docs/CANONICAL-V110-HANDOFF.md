# Canonical Zakaria AI v110 handoff

- Base: v109 canonical (Claude v108 safeguarding + deletion step-up plus v109 retention/source edits).
- New: PostgreSQL-shared account-deletion attempt guard. v110 handler requires migration before deploy. Missing migration intentionally returns 503.
- Preserve 7 main tabs: Daily reflection, Your journey, Ask Zakaria AI, Explore, How it works, Community, Start here; forest green/cream/gold and original logo.
- Preserve all 40 known, 25 new and 20 ordinary Islamic safeguarding fixtures inside the v107 regression, rather than weakening refusal policy.
- Safeguarding source tests and current deletion mocked checks passed; no live Auth verification.
- Next: apply to disposable Supabase first, test actual PostgreSQL concurrency and fresh AMR tokens, restore npm dependencies, then compile React and run real browser security checks.
- Single source for v111: `Zakaria-AI-v110-canonical-from-v109.zip`. Return the whole source and a patch to the next editor.
