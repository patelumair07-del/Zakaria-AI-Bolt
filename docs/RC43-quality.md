# RC43 — Surah practice expansion (candidate)

Baseline: d7e50995b58694a53911d7316751029df1757cc2 (RC42); last full verified build remains RC39.

- 228 new generated metadata exercises (114 name and 114 verse-count), 342 total including number practice. These are content additions, not 228 separate engineering fixes. Existing metadata unchanged, no new scriptural claims or independent source verification.
- Three modes; all/first-30/last-30 scopes; unique choices, balanced deterministic answer positions; explicit skip; no unanswered advancement; one answer per question; accessible progress/status; source link after answer; finite round; missed-question review; restart confirmation; session transition reset; no persisted scores or storage schema changes. Collapsed by default to reduce page clutter.
- 12709 direct isolated assertions passed against the exact core function definitions and 114 metadata entries read from the RC42 Git blob, before this commit. Not a React render, full TypeScript build, browser or device check. Added Vitest regressions for subsequent CI.
- No production merge, deployment, external calls or database changes. Exact RC31 parity remains uncertified.

## Follow-up review
Existing browser test expected an expanded practice section; adjusted it to open the new disclosure and added reverse-name, range, skip, Arabic digit and last-verse interaction checks. Browser execution is still pending. Added search reset, result feedback, punctuation rejection, joined spelling search, pagination collapse, explicit first/last verse controls and Arabic-compatible numeric text entry. Guarded answer events against changed question or mode. 800 isolated search assertions against the existing metadata and equivalent updated search logic passed; these do not establish React/browser acceptance.
