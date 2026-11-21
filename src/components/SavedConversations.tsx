import { useCallback, useEffect, useRef, useState } from "react";
import { encryptBackup, decryptBackup, isEncryptedBackup, MAX_ENCRYPTED_BACKUP_CHARS } from "../features/private-backup-crypto";
import { createPrivateArchiveGuard } from "../features/private-archive-guard";
import type { AuthSession } from "../features/account-api";
import type { ChatMessage } from "../features/chat/types";
import {
  createSavedConversationBackup,
  parseSavedConversationBackup,
  deleteSavedConversation,
  listSavedConversations,
  saveConversation,
  type SavedConversation,
} from "../features/saved-conversations-api";

interface SavedConversationsProps {
  session: AuthSession;
  messages: ChatMessage[];
  onLoad: (messages: ChatMessage[]) => void;
}

export function SavedConversations({ session, messages, onLoad }: SavedConversationsProps) {
  const [items, setItems] = useState<SavedConversation[]>([]);
  const [busy, setBusy] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [backupPassword, setBackupPassword] = useState("");
  const [backupBusy, setBackupBusy] = useState(false);
  const [unlockedArchive, setUnlockedArchive] = useState<SavedConversation[] | null>(null);
  const archiveFileRef = useRef<HTMLInputElement>(null);
  const archiveGuardRef = useRef(createPrivateArchiveGuard());
  const encryptedExportGuardRef = useRef(createPrivateArchiveGuard());
  const activeArchiveOwnerRef = useRef(session.user.id);
  activeArchiveOwnerRef.current = session.user.id;
  // A refreshed token for the SAME account may arrive while an older list,
  // save or delete operation is still resolving. Browser fetch is allowed to
  // be slow or ignore cancellation; stale data must never overwrite new data.
  const activeSessionRef = useRef(session);
  activeSessionRef.current = session;
  const requestEpochRef = useRef(0);
  const requestAbortRef = useRef<AbortController | null>(null);
  const requestBusyRef = useRef(false);
  type RequestTicket = { epoch: number; owner: AuthSession; controller: AbortController };
  const beginRequest = (): RequestTicket | null => {
    if (requestBusyRef.current) return null;
    requestBusyRef.current = true;
    const controller = new AbortController();
    const ticket = { epoch: ++requestEpochRef.current, owner: session, controller };
    requestAbortRef.current = controller;
    setBusy(true);
    return ticket;
  };
  const isCurrentRequest = (ticket: RequestTicket) =>
    ticket.epoch === requestEpochRef.current &&
    ticket.owner === activeSessionRef.current &&
    !ticket.controller.signal.aborted;
  const finishRequest = (ticket: RequestTicket) => {
    if (!isCurrentRequest(ticket)) return;
    requestAbortRef.current = null;
    requestBusyRef.current = false;
    setBusy(false);
  };

  const refresh = useCallback(async () => {
    const ticket = beginRequest();
    if (!ticket) return;
    setError("");
    setNotice("");
    // A replaced/expired session must not keep showing previously fetched
    // private records while its new authentication request is unverified.
    setItems([]);
    setHasLoaded(false);
    try {
      const loaded = await listSavedConversations(session, ticket.controller.signal);
      if (!isCurrentRequest(ticket)) return;
      setItems(loaded);
      setHasLoaded(true);
    } catch (err) {
      if (isCurrentRequest(ticket)) {
        setError(err instanceof Error ? err.message : "Could not load saved conversations.");
      }
    } finally {
      finishRequest(ticket);
    }
  }, [session]);

  useEffect(() => {
    void refresh();
    return () => {
      // Runs on unmount and every session/token transition. An obsolete
      // request can no longer set state, even if its fetch ignores abort.
      requestEpochRef.current += 1;
      requestAbortRef.current?.abort();
      requestAbortRef.current = null;
      requestBusyRef.current = false;
    };
  }, [refresh]);

  const handleSave = useCallback(async () => {
    const ticket = beginRequest();
    if (!ticket) return;
    setError("");
    setNotice("");
    try {
      const saved = await saveConversation(session, messages, ticket.controller.signal);
      if (!isCurrentRequest(ticket)) return;
      setItems((previous) => [saved, ...previous.filter((item) => item.id !== saved.id)].slice(0, 20));
      setNotice("Conversation saved to your account.");
    } catch (err) {
      if (isCurrentRequest(ticket)) {
        setError(err instanceof Error ? err.message : "Could not save this conversation.");
      }
    } finally {
      finishRequest(ticket);
    }
  }, [messages, session]);

  const handleExport = useCallback(() => {
    setError("");
    setNotice("");
    if (!hasLoaded || busy || items.length === 0) return;
    if (!window.confirm("Export unencrypted saved conversations? Anyone with the downloaded file may read your questions and answers.")) return;
    let temporaryUrl: string | null = null;
    let element: HTMLAnchorElement | null = null;
    try {
      const backup = createSavedConversationBackup(items);
      const blob = new Blob([backup], { type: "application/json;charset=utf-8" });
      temporaryUrl = URL.createObjectURL(blob);
      element = document.createElement("a");
      element.href = temporaryUrl;
      element.download = "zakaria-ai-private-saved-chats.json";
      element.style.display = "none";
      document.body.appendChild(element);
      element.click();
      setNotice("Private backup downloaded to this device. Keep it secure and delete unneeded copies.");
    } catch {
      setError("Couldn't create the private saved-chat backup. Refresh and try again.");
    } finally {
      element?.remove();
      if (temporaryUrl) URL.revokeObjectURL(temporaryUrl);
    }
  }, [items, busy, hasLoaded]);

  const handleEncryptedExport = useCallback(async () => {
    if (!hasLoaded || busy || requestBusyRef.current || backupBusy || items.length === 0 || document.hidden) return;
    const guard = encryptedExportGuardRef.current;
    const ticket = guard.begin();
    const ownerAtStart = session.user.id;
    const safeToDownload = () =>
      guard.isCurrent(ticket, !document.hidden) && activeArchiveOwnerRef.current === ownerAtStart;
    setBackupBusy(true);
    setError("");
    setNotice("");
    try {
      const raw = createSavedConversationBackup(items);
      const encrypted = await encryptBackup(raw, backupPassword, "saved-conversations");
      // Password-based encryption can outlive sign-out, page hiding or a
      // session switch. Never download a previous account's private archive
      // after such a boundary.
      if (!safeToDownload()) return;
      const url = URL.createObjectURL(new Blob([encrypted], { type: "application/json;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.download = "zakaria-ai-private-chats.encrypted.json";
      anchor.href = url;
      document.body.appendChild(anchor);
      try { anchor.click(); } finally { anchor.remove(); URL.revokeObjectURL(url); }
      setNotice("Encrypted chat backup saved locally. Keep its password safe; it cannot be recovered.");
    } catch (err) {
      if (safeToDownload()) setError(err instanceof Error ? err.message : "Could not encrypt the saved chat backup.");
    } finally {
      if (safeToDownload()) { setBackupPassword(""); setBackupBusy(false); }
    }
  }, [items, backupPassword, busy, hasLoaded, backupBusy, session.user.id]);

  const clearArchive = useCallback(() => {
    archiveGuardRef.current.invalidate();
    setUnlockedArchive(null);
  }, []);
  // Install privacy listeners even BEFORE decryption finishes. The previous
  // implementation only listened after an archive was already unlocked, so a
  // hidden tab could re-display sensitive data when a slow decrypt resolved.
  useEffect(() => {
    // React StrictMode replays mount effects in development; each setup needs
    // its own live guard after the previous cleanup disposed the old one.
    archiveGuardRef.current = createPrivateArchiveGuard();
    encryptedExportGuardRef.current = createPrivateArchiveGuard();
    const onVisibility = () => { if (document.hidden) { clearArchive(); encryptedExportGuardRef.current.invalidate(); setBackupPassword(""); setBackupBusy(false); } };
    const onPageExit = () => { clearArchive(); encryptedExportGuardRef.current.invalidate(); setBackupPassword(""); setBackupBusy(false); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageExit);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageExit);
      archiveGuardRef.current.dispose();
      encryptedExportGuardRef.current.dispose();
    };
  }, [clearArchive]);
  // Even if React reuses this component during an account change, the private
  // decrypted archive must not survive that boundary.
  useEffect(() => { clearArchive(); encryptedExportGuardRef.current.invalidate(); setBackupPassword(""); setBackupBusy(false); }, [session.user.id, session.access_token, clearArchive]);
  useEffect(() => {
    if (!unlockedArchive) return;
    const timer = window.setTimeout(clearArchive, 15 * 60_000);
    return () => window.clearTimeout(timer);
  }, [unlockedArchive, clearArchive]);

  const unlockArchive = async (file?: File) => {
    if (!file || backupBusy || document.hidden) return;
    setBackupBusy(true);
    setError("");
    setNotice("");
    clearArchive();
    const guard = archiveGuardRef.current;
    const ticket = guard.begin();
    const ownerAtStart = session.user.id;
    const safeToShow = () => guard.isCurrent(ticket, !document.hidden) && activeArchiveOwnerRef.current === ownerAtStart;
    try {
      if (file.size > MAX_ENCRYPTED_BACKUP_CHARS) throw new Error("The archive is too large.");
      let raw = await file.text();
      if (raw.length > MAX_ENCRYPTED_BACKUP_CHARS) throw new Error("The archive is too large.");
      if (!safeToShow()) return;
      if (isEncryptedBackup(raw)) raw = await decryptBackup(raw, backupPassword, "saved-conversations");
      if (!safeToShow()) return;
      const parsed = parseSavedConversationBackup(raw);
      if (!safeToShow()) return;
      setUnlockedArchive(parsed);
      setNotice("Archive unlocked locally. Nothing was uploaded or restored to your account.");
    } catch (err) {
      if (safeToShow()) setError(err instanceof Error ? err.message : "Couldn't read the chat archive.");
    } finally {
      // The state is never re-enabled after a tab-hide or account switch; the
      // password is cleared regardless. A stale task cannot reveal the archive.
      if (safeToShow()) {
        setBackupPassword("");
        setBackupBusy(false);
        if (archiveFileRef.current) archiveFileRef.current.value = "";
      }
    }
  };

  const handleDelete = useCallback(async (id: string) => {
    if (requestBusyRef.current) return;
    if (!window.confirm("Delete this saved conversation? This cannot be undone.")) return;
    const ticket = beginRequest();
    if (!ticket) return;
    setError("");
    setNotice("");
    try {
      await deleteSavedConversation(session, id, ticket.controller.signal);
      if (!isCurrentRequest(ticket)) return;
      setItems((previous) => previous.filter((item) => item.id !== id));
      setNotice("Saved conversation deleted.");
    } catch (err) {
      if (isCurrentRequest(ticket)) {
        setError(err instanceof Error ? err.message : "Could not delete this conversation.");
      }
    } finally {
      finishRequest(ticket);
    }
  }, [session]);

  return <div className="saved-conversations">
    <div className="saved-conversations-heading">
      <div><h3>Saved conversations</h3><p>Only conversations you choose to save are stored in your account.</p></div>
      <div className="saved-conversation-actions">
        <button type="button" className="account-secondary" onClick={handleExport} disabled={busy || backupBusy || !hasLoaded || items.length === 0}>Export unencrypted JSON</button>
        <label htmlFor="saved-chat-backup-password">Backup password (12–256 characters)</label>
        <input id="saved-chat-backup-password" type="password" autoComplete="new-password" minLength={12} maxLength={256} value={backupPassword} onChange={(event) => setBackupPassword(event.target.value)} placeholder="Encrypt chat archive" />
        <button type="button" className="account-secondary" onClick={() => void handleEncryptedExport()} disabled={busy || backupBusy || !hasLoaded || items.length === 0 || backupPassword.length < 12}>Encrypt &amp; export chats</button>
        <label htmlFor="saved-chat-archive-file">Open a local chat backup (.json)</label>
        <input id="saved-chat-archive-file" type="file" accept="application/json,.json" ref={archiveFileRef} onChange={(event) => void unlockArchive(event.target.files?.[0])} disabled={backupBusy} />
        <button type="button" className="account-secondary" onClick={() => void handleSave()} disabled={busy || !hasLoaded || items.length >= 20 || !messages.some((message) => message.role === "user" && (message.status === "demo" || message.status === "live"))}>
          {busy ? "Please wait…" : "Save current chat"}
        </button>
      </div>
    </div>
    {busy && items.length === 0 && <p className="account-message" role="status">Loading saved conversations…</p>}
    {!busy && items.length === 0 && !error && <p className="saved-conversations-empty">No saved conversations yet.</p>}
    {items.length > 0 && <p className="saved-conversations-empty">Unencrypted exports reveal your questions and answers to anyone with the file. Encrypted backups protect downloaded copies, not chats already stored on the server. Keep the password safely; it cannot be recovered. Do not share them casually. Export does not certify religious accuracy.</p>}
    {items.length >= 20 && <p className="saved-conversations-empty">You have 20 saved conversations. Delete one before saving another.</p>}
    {items.length > 0 && <ul className="saved-conversations-list">
      {items.map((item) => <li key={item.id} className="saved-conversation-item">
        <div className="saved-conversation-copy"><strong>{item.title}</strong><span>{new Date(item.updated_at).toLocaleDateString()} · {item.messages.length} messages</span></div>
        <div className="saved-conversation-actions">
          <button type="button" className="account-secondary" disabled={busy} onClick={() => {
            if (messages.length > 0 && !window.confirm("Loading this saved conversation replaces the current chat. Save the current chat first if you want to keep it. Continue?")) return;
            onLoad(item.messages);
          }}>Load</button>
          <button type="button" className="account-secondary" disabled={busy} onClick={() => void handleDelete(item.id)}>Delete</button>
        </div>
      </li>)}
    </ul>}
    {unlockedArchive && <section aria-label="Unlocked local chat archive" className="saved-conversations-archive">
      <h4>Local archive preview — {unlockedArchive.length} conversations</h4>
      <p>Private and temporary. Automatically locks when this tab is hidden or after 15 minutes. This preview does not restore anything to your account.</p>
      <button type="button" className="account-secondary" onClick={clearArchive}>Lock and clear preview</button>
      <ul className="saved-conversations-list">
        {unlockedArchive.map((entry) => <li className="saved-conversation-item" key={entry.id}>
          <strong dir="auto">{entry.title}</strong>
          <span>{entry.messages.length} messages</span>
          <button type="button" className="account-secondary" onClick={() => {
            if (!window.confirm("Replace the current chat with this local archive conversation? This does not save it to your account.")) return;
            onLoad(entry.messages);
            clearArchive();
          }}>Open in chat</button>
        </li>)}
      </ul>
    </section>}
    {notice && <p className="account-message" role="status">{notice}</p>}
    {error && <div><p className="account-error" role="alert">{error}</p><button type="button" className="account-secondary" onClick={() => void refresh()} disabled={busy}>Refresh saved conversations</button></div>}
  </div>;
}
