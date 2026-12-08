# Zakaria AI v158 — portable study progress backup and restore

## Delivered

- Added an explicit JSON export and restore flow for the Student Study Hub's 12 self-ticked course checkmarks across Hifz, Alimiyyah, Sanatayn and Foundations.
- Export schema is versioned and capped at 4 KB. The parser requires an exact root shape, canonical ISO timestamp, exactly four known course IDs and three boolean checks per course.
- Export payload excludes account IDs, personal references, lesson notes, reflection text, flashcard decisions, chat, Salah data, session tokens and consent state.
- Import is a two-step action: select and validate the file, inspect its date, course totals and the exact before-and-after state of every task, then explicitly confirm replacement of the 12 checkmarks.
- Import updates only the 12 approved checklist booleans. In-session notes, reminders, learning-route state and self-review state are not overwritten.
- Import does not change the device-save consent setting. If device saving was already enabled, the imported checkmarks are written to the existing account-partitioned browser key; otherwise the restored checkmarks remain session-only and saving stays OFF. A storage failure is reported honestly.
- Export remains available even when device saving is OFF. It exports only the current in-memory checkmarks and does not silently enable persistence. Import likewise does not silently enable persistence.
- Added 58 deterministic malformed-file, schema, size, privacy, restore-preservation, account-switch isolation, stale asynchronous file-read cancellation, page lifecycle/unmount cancellation and UI contract checks to the offline verification suite, plus 31 focused Vitest unit tests: 15 for backup parsing/restore, 12 for account-partitioned device storage and 4 for page-exit/BFCache lifecycle cleanup and listener detachment.

## Boundaries

- Backups are unencrypted JSON files. Anyone with access to the file can read the checkmarks.
- Files are not uploaded, synced or sent to an AI provider.
- The backup is not an account backup and does not contain personal study notes or other private records.
- Importing a backup is not evidence of course completion, attendance, memorisation accuracy, Tajweed or religious merit.
- No database migration, Supabase write, provider call, production deployment or merge was performed.

## Verification

The 58-check Node smoke suite is registered in `npm run verify:offline`, exposed as `npm run smoke:v158-study-progress-backup`, and included in the main CI workflow. The 31-test Vitest suite is discovered by the standard `npm test` command. An isolated Node 22.16 harness ran 21 runtime cases against a copy of the backup helper and a minimal progress-storage dependency stub: 21/21 passed. A separate harness ran 13/13 storage checks against a copy of the progress-storage module, covering account partitions, consent withdrawal, validation and storage failures. A strict TypeScript no-emit check of the isolated backup-helper harness also passed. This is not execution of the repository's smoke script or full application build. The latest GitHub Actions jobs failed within roughly two seconds and returned null step lists, one check annotation per failed job, no downloadable logs (`BlobNotFound`) and no artifacts. The failure cause is unknown. The repository suite, Vitest, full app typecheck/build and real-browser file-picker/download/account-switch test remain unverified.
