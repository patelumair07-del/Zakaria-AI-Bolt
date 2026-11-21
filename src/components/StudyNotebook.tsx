import { useEffect, useRef, useState } from "react";
import { encryptBackup, decryptBackup, isEncryptedBackup, MAX_ENCRYPTED_BACKUP_CHARS } from "../features/private-backup-crypto";
import { exportStudyNotebook, exportStudyBackup, searchStudyBookmarks, sourcedStudyBookmarks, studyNotebookKeyForAccount, MAX_NOTEBOOK_BACKUP_BYTES, MAX_STUDY_BOOKMARKS, type StudyBookmark } from "../features/study-notebook/notebook";
import { affectsNotebookStorageKey } from "../features/study-notebook/storage-sync";

interface Props {
  bookmarks: StudyBookmark[];
  onRemove: (id: string) => void;
  onToggleChecked: (id: string, checked: boolean) => void;
  onClear: () => void;
  onImport: (raw: string, expectedAccountId: string | null) => void;
  accountId: string | null;
  status: string;
}

/** This view does not contact the backend and never marks source material as authenticated. */
export function StudyNotebook({ bookmarks, onRemove, onToggleChecked, onClear, onImport, accountId, status }: Props) {
  const backupFileRef = useRef<HTMLInputElement>(null);
  // If sign-out or account switching unmounts this workspace while reading or
  // decrypting a backup, discard the old asynchronous continuation.
  const accountTaskEpochRef = useRef(0);
  useEffect(() => () => { accountTaskEpochRef.current += 1; }, [accountId]);
  const [backupStatus, setBackupStatus] = useState("");
  const [search, setSearch] = useState("");
  const [sourcedOnly, setSourcedOnly] = useState(false);
  const [uncheckedOnly, setUncheckedOnly] = useState(false);
  const [sort, setSort] = useState<"newest" | "oldest" | "needs-review">("newest");
  const [exportError, setExportError] = useState("");
  const [backupPassword, setBackupPassword] = useState("");
  const [backupBusy, setBackupBusy] = useState(false);
  // A ref locks synchronously. React's state update may not commit before a
  // second file-selection/export event, so state alone is not a race guard.
  const backupInFlightRef = useRef(false);
  const startBackupOperation = () => {
    if (backupInFlightRef.current) return false;
    backupInFlightRef.current = true;
    setBackupBusy(true);
    return true;
  };
  const finishBackupOperation = () => {
    backupInFlightRef.current = false;
    setBackupBusy(false);
    setBackupPassword("");
    if (backupFileRef.current) backupFileRef.current.value = "";
  };
  useEffect(() => {
    let key: string;
    try { key = studyNotebookKeyForAccount(accountId); } catch { return; }
    const onStorage = (event: StorageEvent) => {
      try {
        if (event.storageArea !== window.localStorage) return;
      } catch { return; }
      if (!affectsNotebookStorageKey(event.key, key)) return;
      // Another tab may have deleted/replaced the notes *during* file read or
      // PBKDF2 decryption. Invalidate that operation so it cannot reimport stale
      // private notes after a user's change elsewhere.
      accountTaskEpochRef.current += 1;
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [accountId]);
  // Work from a copy; sorting must never mutate the App-owned account notebook.
  const matches = [...searchStudyBookmarks(sourcedOnly ? sourcedStudyBookmarks(bookmarks) : bookmarks, search)]
    .filter(item => !uncheckedOnly || !item.checkedByUser)
    .sort((a, b) => sort === "oldest" ? a.addedAt - b.addedAt
      : sort === "needs-review" ? Number(a.checkedByUser) - Number(b.checkedByUser) || b.addedAt - a.addedAt
      : b.addedAt - a.addedAt);
  const checked = bookmarks.filter((item) => item.checkedByUser).length;
  const sourced = sourcedStudyBookmarks(bookmarks).length;

  const exportNotes = () => {
    if (!window.confirm("Export readable, unencrypted notes to a text file? Anyone with the file can read the answers.")) return;
    try {
      const file = new Blob([exportStudyNotebook(bookmarks)], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "zakaria-ai-personal-study-notes.txt";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportError("");
    } catch {
      setExportError("This browser could not export your notes. No data was sent.");
    }
  };

  const downloadBackup = () => {
    if (!window.confirm("Export a readable, unencrypted JSON backup? Prefer encrypted backup for private questions.")) return;
    try {
      const file = new Blob([exportStudyBackup(bookmarks, Date.now())], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "zakaria-ai-study-notebook-backup.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setBackupStatus("Backup downloaded. It contains private, unencrypted AI answers—store it securely.");
    } catch { setBackupStatus("Could not download a backup. No data was sent."); }
  };

  const downloadEncryptedBackup = async () => {
    if (!startBackupOperation()) return;
    const taskEpoch = accountTaskEpochRef.current;
    try {
      const raw = exportStudyBackup(bookmarks, Date.now());
      const encrypted = await encryptBackup(raw, backupPassword, "study-notebook");
      if (taskEpoch !== accountTaskEpochRef.current) return;
      const file = new Blob([encrypted], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "zakaria-ai-study-notebook.encrypted.json";
      document.body.appendChild(anchor);
      try { anchor.click(); } finally { anchor.remove(); URL.revokeObjectURL(url); }
      setBackupStatus("Encrypted backup saved locally. Keep the password safe: it cannot be recovered.");
    } catch (error) {
      if (taskEpoch === accountTaskEpochRef.current) setBackupStatus(error instanceof Error ? error.message : "Could not encrypt this backup.");
    } finally { finishBackupOperation(); }
  };

  const importBackup = async (file?: File) => {
    if (!file || !startBackupOperation()) return;
    const taskEpoch = accountTaskEpochRef.current;
    const expectedAccountId = accountId;
    try {
      if (file.size > MAX_ENCRYPTED_BACKUP_CHARS) throw new Error("The selected file is too large.");
      let raw = await file.text();
      if (raw.length > MAX_ENCRYPTED_BACKUP_CHARS) throw new Error("The selected file is too large.");
      if (isEncryptedBackup(raw)) {
        raw = await decryptBackup(raw, backupPassword, "study-notebook");
      }
      if (taskEpoch !== accountTaskEpochRef.current) return;
      if (raw.length > MAX_NOTEBOOK_BACKUP_BYTES) throw new Error("The decrypted backup is too large.");
      if (!window.confirm("Merge notes from this file into this browser? Existing notes will be kept. Files may contain private or incorrect AI answers.")) return;
      if (taskEpoch !== accountTaskEpochRef.current) return;
      // The parent must separately compare expectedAccountId with its *current*
      // auth session before modifying a different account's notebook.
      onImport(raw, expectedAccountId);
      setBackupStatus("");
    } catch (error) {
      if (taskEpoch === accountTaskEpochRef.current) setBackupStatus(error instanceof Error ? error.message : "The backup could not be read.");
    } finally { finishBackupOperation(); }
  };

  return (
    <section id="study-notebook" className="study-notebook-section" aria-labelledby="study-notebook-title">
      <div className="study-notebook-inner">
        <p className="study-notebook-eyebrow">Personal learning</p>
        <h2 id="study-notebook-title">My study notebook</h2>
        <p>Save an AI answer using its <strong>Save to notebook</strong> button. Search it later, mark your own checking progress, or export your notes. Each saved answer is limited to a 2,500-character excerpt, so long responses are shortened. A clickable Qur’an/hadith link appears only when its citation metadata passes source validation; it is still not scholarly authentication. Saving is <strong>not</strong> source verification or scholar approval.</p>
        <p className="study-notebook-warning" role="note"><strong>Privacy:</strong> Only answers you explicitly save are stored in this browser’s local storage. Guest notes and each signed-in account’s notes are stored separately, but neither is encrypted or synced. Existing guest notes remain available in guest mode; use the backup and restore buttons to transfer them deliberately. Notes are not sent to mosque reviewers. Anyone with access to this browser profile may read them. Avoid saving personal or sensitive information.</p>
        <div className="study-notebook-stats" aria-live="polite"><span>{bookmarks.length}/{MAX_STUDY_BOOKMARKS} saved answers</span><span>{checked} personally checked — not scholarly authentication</span><span>{sourced} have source-bound retrieval links</span></div>
        <label htmlFor="study-notebook-search">Search saved answers</label>
        <input id="study-notebook-search" className="study-notebook-search" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} placeholder="Search words or references…" />
        <label className="study-notebook-check"><input type="checkbox" checked={sourcedOnly} onChange={(event) => setSourcedOnly(event.target.checked)} /> Show only notes with validated retrieval links</label>
        <label className="study-notebook-check"><input type="checkbox" checked={uncheckedOnly} onChange={(event) => setUncheckedOnly(event.target.checked)} /> Show only notes I have not personally checked</label>
        <label htmlFor="study-notebook-sort">Sort saved answers</label>
        <select id="study-notebook-sort" value={sort} onChange={(event) => setSort(event.target.value as "newest" | "oldest" | "needs-review")}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="needs-review">Needs review first</option>
        </select>
        <button type="button" onClick={() => { setSearch(""); setSourcedOnly(false); setUncheckedOnly(false); setSort("newest"); }}
          disabled={!search && !sourcedOnly && !uncheckedOnly && sort === "newest"}>Clear notebook filters</button>
        <p className="study-notebook-meta" role="status">Showing {matches.length} of {bookmarks.length} saved answers. Filters never change or transmit your notes.</p>
        <div className="study-notebook-actions">
          <button type="button" onClick={exportNotes} disabled={bookmarks.length === 0 || backupBusy}>Export notes (.txt)</button>
          <button type="button" onClick={downloadBackup} disabled={bookmarks.length === 0 || backupBusy}>Unencrypted backup (.json)</button>
          <label htmlFor="study-notebook-backup-password">Backup password (12–256 characters)</label>
          <input id="study-notebook-backup-password" type="password" autoComplete="new-password" value={backupPassword} disabled={backupBusy} minLength={12} maxLength={256} onChange={(event) => setBackupPassword(event.target.value)} placeholder="Password for encrypted backup/restore" aria-describedby="study-notebook-backup-disclosure" />
          <button type="button" onClick={() => void downloadEncryptedBackup()} disabled={backupBusy || bookmarks.length === 0 || backupPassword.length < 12}>Encrypt &amp; download backup</button>
          <label htmlFor="study-notebook-import" className="study-notebook-import-label">Restore/merge a backup</label>
          <input id="study-notebook-import" ref={backupFileRef} type="file" disabled={backupBusy} accept="application/json,.json" onChange={(event) => { void importBackup(event.target.files?.[0]); }} aria-describedby="study-notebook-backup-disclosure" />
          <button type="button" onClick={() => { if (window.confirm("Delete all locally saved study answers from this browser? This cannot be undone.")) onClear(); }} disabled={bookmarks.length === 0 || backupBusy}>Delete all notes</button>
        </div>
        <p id="study-notebook-backup-disclosure" className="study-notebook-warning">Plain JSON/text backups are readable; encrypted JSON backups use an on-device password. Your browser's saved notes themselves remain unencrypted. Use the password field above to unlock encrypted backups. Losing the password makes encrypted backups unrecoverable. Importing never sends data to the mosque or AI provider, never replaces existing notes and never authenticates references. The 30-note limit still applies.</p>
        <p role="status" aria-live="polite">{[backupStatus, status, exportError].filter(Boolean).join(" ")}</p>
        {bookmarks.length === 0 ? <p>No saved answers yet. Use the chat above to save an answer for your own review.</p> : matches.length === 0 ? <p>No notes match that search.</p> : (
          <ul className="study-notebook-list">
            {matches.map((item) => (
              <li key={item.id} className="study-notebook-card">
                <h3 dir="auto">{item.title}</h3>
                <p className="study-notebook-meta">Saved {new Date(item.addedAt).toLocaleDateString()}</p>
                {item.sourceReference && <p className="study-notebook-meta">Reference stated by AI (not independently verified): <span dir="auto">{item.sourceReference}</span></p>}
                {item.source && <p className="study-notebook-meta">Retrieval source: <a href={item.source.sourceUrl} target="_blank" rel="noopener noreferrer">Open source record (external website)</a>. This metadata check does not certify the translation, interpretation or hadith grade.</p>}
                <details><summary>Read saved answer</summary><p className="study-notebook-answer" dir="auto">{item.answer}</p></details>
                <label className="study-notebook-check"><input type="checkbox" checked={item.checkedByUser} onChange={(event) => onToggleChecked(item.id, event.target.checked)} /> I checked this myself (not a scholarly certification)</label>
                <button type="button" onClick={() => onRemove(item.id)}>Remove note</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
