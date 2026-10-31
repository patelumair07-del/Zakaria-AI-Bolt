# Zakaria AI v64 — Urdu preview repair and audit

## Actual changes
- Expanded the standalone HTML preview's Urdu toggle from hero-only text to 21 additional static interface targets, with reversible English/Urdu text.
- Added Urdu language search support: preserve Urdu Unicode in query normalisation and match Urdu aliases for the six pathway topics.
- Retained the explicit partial-translation notice; generated demo answers, safety copy, and the actual React app remain English-only.
- Added `scripts/smoke-preview-urdu.mjs` (26 source-level assertions) and checked extracted preview JavaScript syntax.

## Executed verification
- Existing dependency-free aggregate: 100,000/100,000 assertions across 50 suites (unchanged).
- Urdu-specific source-level checks: 26/26 (separate, not included in aggregate).
- Website preview checks: 31/31 (included in aggregate).
- Syntax scan: 94 TS/TSX files transpiled with no syntax diagnostics.
- JavaScript preview: `node --check` passed.

## Unresolved issues and limitations
- One million assertions **not achieved**. It would be misleading to inflate counts without new meaningful coverage.
- Urdu remains partial and demo-only. A proper bilingual React app needs message language selection, translated static copy, provider request/response language policy, RTL handling and human-reviewed safety translations.
- No live browser/device checks or production build were performed in this continuation.
- The earlier 69.4% implementation estimate is not raised because the work is limited to the standalone preview.
