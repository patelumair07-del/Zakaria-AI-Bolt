/**
 * Honest user-facing messages for the account deletion flow.
 * Do NOT equate a Supabase Auth success with independent proof that every
 * database row, backup, exported file, or operational log is removed.
 */
export const ACCOUNT_DELETION_WARNING =
  "This action removes your Supabase Auth account and is intended to remove your profile and saved chats through database cascade rules. Live database cleanup has not been independently verified. Browser-stored notes, locally downloaded files, service logs and backups are not cleared by deleting the account.";

export const ACCOUNT_DELETION_SUCCESS =
  "Supabase Auth confirmed the account deletion request. This is not verification that all copies of your data have been erased. Profile and saved-chat cleanup depends on deployed database rules; browser-stored notes, exported files and any permitted backups or logs may remain.";

export const ACCOUNT_DELETION_RETENTION_NOTICE =
  "Account deletion requests the removal of your Supabase Auth identity and, where the deployed database cascade is correctly configured, your account profile and saved conversations. Local study notes and files exported to your device are separate and are not deleted automatically. Backups, security counters and service-provider logs may follow separate, operator-approved retention periods. These periods and the live database cleanup must be verified before public release.";
