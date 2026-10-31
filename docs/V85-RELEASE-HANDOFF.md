# v85 delivery handoff

## What to open

- `src/App.tsx` mounts `DeenActivityHub` once.
- `src/components/DeenActivityHub.tsx` houses 50 exercises, optional encrypted backup and scholar question draft.
- `src/features/deen-activity-hub.ts` contains 50 non-authoritative, unique exercises.
- `src/features/deen-activity-backup.ts` validates private backup content without network/storage.
- `src/features/private-backup-crypto.ts` binds each encrypted backup to its purpose (`deen-activities` is new).
- `scripts/smoke-v85-deen-activities.mjs` exercises the actual pure TS modules and validates UI source wiring.

## Privacy and scope

No activities, passwords or religious notes are automatically uploaded. A user may optionally copy a draft or download an encrypted file. Previously downloaded files and the clipboard remain outside of Zakaria AI's deletion control. Import requires the correct password, a structurally valid payload and explicit user confirmation. Activity checkmarks are learner-operated and never constitute Islamic-source verification.

## Release gate

**Not launch-approved.** Complete the missing npm-dependent build, real DB and live staging/security/religious reviews described in `PROJECT-PROGRESS-v85.md`.
