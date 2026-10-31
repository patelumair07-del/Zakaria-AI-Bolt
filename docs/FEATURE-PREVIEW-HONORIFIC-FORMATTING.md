# Feature preview — conservative Islamic honorific formatting

## Why
Consistent etiquette in assistant prose can make the experience feel more respectful. Automated formatting must not silently rewrite user content, quoted material, code, source links, or retrieved Qur'an/hadith metadata.

## Before
Assistant message text was rendered as returned, with no display-only honorific helper.

## After
Assistant message prose now adds ` (SWT)` after standalone `Allah` and ` (peace be upon him)` after `Prophet Muhammad` when an accepted honorific is not already present. Existing `SWT`, `SAW`, `PBUH`, `ﷺ`, and `ﷻ` forms are preserved. Repeated formatting is idempotent.

The helper skips user messages, error content, separately rendered source panels, Markdown blockquotes, inline/fenced code, straight/curly quoted text, and URLs. It changes display text only; it does not rewrite stored conversation content or retrieved source records.

## Verification
- `node --experimental-strip-types scripts/smoke-honorific-formatting.mjs`: 15/15 assertions.
- `npm run verify:offline`: 371/371 assertions across 21 suites.
- `npm run syntax:scan`: 74 TypeScript/TSX files, zero syntax diagnostics.
- `npm run scan:secrets`: heuristic scan passed.

## Limitations
This is conservative English-language formatting, not a comprehensive Arabic honorific engine or scholarly style guide. Reviewers should check natural-language edge cases and screen-reader behaviour. Full dependency-backed tests and a production build remain blocked by the existing incomplete dependency tree; no live services or database were changed.
