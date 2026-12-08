# Zakaria AI v158 — portable study progress backup and restore

## Delivered

- Added an explicit JSON export and restore flow for the Student Study Hub's 12 self-ticked course checkmarks across Hifz, Alimiyyah, Sanatayn and Foundations.
- Export schema is versioned and capped at 4 KB. The parser requires an exact root shape, canonical ISO timestamp, exactly four known course IDs and three boolean checks per course.
- Export payload excludes account IDs, personal references, lesson notes, reflection text, flashcard decisions, chat, Salah data, session tokens and consent state.
- Import is a two-step action: select and validate the file, inspect its date and completion count, then explicitly confirm replacement of the 12 checkmarks.
- Import updates only the 12 approved checklist booleans. In-session notes, reminders, learning-route state and self-review state are not overwritten.
- Import does not change the device-save consent setting. If device saving was already enabled, the imported checkmarks are written to the existing account-partitioned browser key; otherwise the restored checkmarks remain session-only and saving stays OFF. A storage failure is reported honestly.
- Export remains available even when device saving is OFF. It exports only the current in-memory checkmarks and does not silently enable persistence. Import likewise does not silently enable persistence.
- Added deterministic malformed-file, schema, size, privacy and UI contract tests to the offline verification suite.

## Boundaries

- Backups are unencrypted JSON files. Anyone with access to the file can read the checkmarks.
- Files are not uploaded, synced or sent to an AI provider.
- The backup is not an account backup and does not contain personal study notes or other private records.
- Importing a backup is not evidence of course completion, attendance, memorisation accuracy, Tajweed or religious merit.
- No database migration, Supabase write, provider call, production deployment or merge was performed.

## Verification

The new focused Node smoke suite is part of `npm run verify:offline`. It is a source-level and parser-level regression suite, not a substitute for Vitest, TypeScript, a production build or a real-browser file-picker/download test. Those full gates remain required before release.
