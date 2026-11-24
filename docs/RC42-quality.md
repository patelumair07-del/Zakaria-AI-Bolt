# RC42 usability and read-only prayer improvements
Dua appearance options are session-only, with original scripture unchanged. Mobile menu focus/scroll restoration and canonical trailing slash handling improved. Personal Jamaat viewer reads only the existing optional prayer record; exact date and congregation vs beginning values are kept separate, with no official or calculated times. Browser tests added; full CI verification required. RC39 remains last fully verified. No new database keys or production deployment.

Added paginated saved-timetable rows, explicit favourite/format preferences and confirmed deletion of only an exact mosque/date row. All writes use the existing expected-byte save and original prayer schema; no new prayer storage key. Editing a row to a different date creates a separate row by design.

Additional client-only religious claim guard detects explicit unretrieved numeric references (including Arabic digit forms), attributed quotations and narrow affirmative institutional endorsements. It does not authenticate hadith or verify meanings; server deployment unchanged. Arabic-Indic search and manual verse reference inputs now normalize digits without rewriting displayed text.

Read-only fixed-key local inventory added to backup page; hides guest inventory during staging account sessions, reports presence only, and exports a static accessibility/privacy review checklist without user record details. New offline module test harness uses an already-installed TypeScript compiler, temporary output, synthetic fixtures and no dependencies/network. This is supplementary, not a replacement for full CI.

Private optional Gasht variants, Mashwarah agenda and Khurooj packing tools are session-only, separate from original 18 checks. Read-only study conflict comparison distinguishes baseline/current saved/unsaved draft; no automatic merge. Draft unload warning now retains valid blocked course changes and covers the original Dawah checklist.

Shared bounded JSON body reader adds strict UTF-8, byte cap and cancellation for the entire response, including standalone Qur’an lookup (client module only, no Edge deployment). Qur’an parser uses local names and exact expected edition label. Chat composer and local inventory clear on staging session transitions. Study comparison rejects oversized records.

Follow-up review aligned original integration test label with retrieved/untrusted source wording, JSON-quotes retrieved text to avoid forged line-delimiters, and removes abort listener after each streamed read to avoid accumulating pending races. The separate deployed Edge source implementation has not been updated or verified.

Offline harness expanded to cover private preparation, all five course comparison models, strict response decoding, and bounded abort-listener lifetime. Additional browser interaction tests cover three Dawah tools and local inventory. Fixed case-insensitive saved mosque filter and bounded blocked study draft review; clarified optional draft reset behavior.

Encrypted backup audit preserves RC9 parameters and original seven key types. Oversized local records are blocked before JSON parsing and not retained in preview; passphrases and file selection are cleared explicitly and on session transitions; stale asynchronous results are discarded, with no claim that WebCrypto computation itself is cancellable. Added busy ref to prevent simultaneous export/decrypt operations and invalid receipt action checks.

Separate reproducible vault rehearsal covers all 128 presence/missing combinations, seven injected write-failure positions, wrong password, tampered ciphertext, and independent Node crypto generation/decryption of synthetic RC9-compatible fixtures. This is format interoperability evidence, not proof of the missing RC31 binary or a new encryption format.
