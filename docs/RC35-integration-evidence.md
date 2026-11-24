
# RC35 integration evidence and boundaries

Preserved branch: zakaria-rc32-lockfile-ci-20261123. No main merge or deployment.

## Original source recovery
The exact RC31 standalone binary (1,215,744 bytes, SHA-256 194c0bedd3c107cca885988126e8abf8b90d83c0029b1658c5c1aad9f0144b6a) was not recovered. No re-created binary is labelled RC31.
The indexed older RC23 file, Zakaria-AI-Cross-Device-RC23.html (1,187,989 bytes), exposed original source text:
- lines 554–567: portable prayer key, six prayer names, two time fields per row, 3660 row limit, normalized identity, Friday and DST gates, format and favorite.
- lines 1125–1143: five original course definitions and revision key/shape.
- lines 1229–1248: six Dawah areas and original record key.
- lines 1583–1634: original RC9 encrypted format, PBKDF2 parameters, seven supported entries and portable prayer canonicalizer.
- lines 2584–2681: original Quick Find aliases, ranking, pinned/recent limits and six featured destinations.
These are source-contract recovery, not proof of exact RC31 route parity. New strict validators reject unknown data rather than discard it.

## Production constraints
- No fabricated prayer times, live Hadith citations or institutional authorisation.
- Account UI is staging opt-in only, with in-memory session credentials; no automatic personal record sync.
- No real accounts created during automated testing. Dedicated staging accounts and physical devices remain mandatory before certification.
- No original saved data is rewritten without explicit action. Seven-key backup import restores missing records only; prayer export is opt-in.
