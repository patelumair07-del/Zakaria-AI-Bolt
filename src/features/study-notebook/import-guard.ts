/**
 * Prevent an asynchronous notebook import from writing into a different
 * authenticated browser account after sign-out or account switching.
 *
 * This is a client-side guard only; do not describe localStorage as secure
 * server-side account isolation or encryption.
 */
export function mayApplyNotebookImport(
  expectedAccountId: string | null,
  currentAccountId: string | null,
): boolean {
  return expectedAccountId === currentAccountId;
}
