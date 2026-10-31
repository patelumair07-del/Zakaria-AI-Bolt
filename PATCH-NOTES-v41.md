# Zakaria AI v41 — Retrieval boundary regression coverage

## Changes
- Added regression tests for non-string runtime questions, zero/negative limits, infinite limits, and non-string runtime category values.
- Kept the existing fail-closed retrieval behavior: malformed categories produce no documents; malformed questions are treated as empty input; finite limits are clamped to the supported range and non-finite limits use the default.
- No new religious content or unverified local mosque facts were added.

## Validation status
- Source-level dependency-free checks, syntax scan, and secret-pattern scan are run for this handoff.
- The new Vitest regression cases are authored but are not reported as executed unless the dependency-backed Vitest run succeeds.
- This pass does not establish production build success, live provider correctness, Supabase migration/auth behavior, human scholarly review, or mosque approval.
