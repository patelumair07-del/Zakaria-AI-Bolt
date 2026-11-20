/**
 * Browser StorageEvent.key is null for localStorage.clear(), not just a
 * write/remove to one named key. Treat a site-wide clear as deletion of the
 * currently displayed notebook, including account-scoped and guest notebooks.
 *
 * Browser storage is unencrypted; this helper is about correct UI state,
 * not cryptographic or server-side isolation.
 */
export function affectsNotebookStorageKey(
  changedKey: string | null,
  activeNotebookKey: string,
): boolean {
  return changedKey === null || changedKey === activeNotebookKey;
}
