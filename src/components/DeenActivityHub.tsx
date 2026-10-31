import { useEffect, useMemo, useRef, useState } from "react";
import { LEARNING_ACTIVITIES } from "../features/deen-activity-hub";
import { serialiseActivitySnapshot, parseActivitySnapshot, formatActivityScholarQuestion } from "../features/deen-activity-backup";
import { encryptBackup, decryptBackup, isEncryptedBackup } from "../features/private-backup-crypto";
import { createPrivateArchiveGuard } from "../features/private-archive-guard";

/** Session-only. No server calls, localStorage persistence or tracking. Backups are opt-in encrypted files. */
export function DeenActivityHub() {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [showDone, setShowDone] = useState(true);
  const [password, setPassword] = useState("");
  const [backupBusy, setBackupBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const guardRef = useRef(createPrivateArchiveGuard());
  useEffect(() => {
    guardRef.current = createPrivateArchiveGuard();
    const hide = () => { if (document.hidden) { guardRef.current.invalidate(); setPassword(""); setBackupBusy(false); } };
    const leave = () => { guardRef.current.invalidate(); setPassword(""); setBackupBusy(false); };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
      guardRef.current.dispose();
    };
  }, []);
  const categories = ["All", ...new Set(LEARNING_ACTIVITIES.map(item => item.category))];
  const visible = useMemo(() => LEARNING_ACTIVITIES.filter(item =>
    (category === "All" || item.category === category) &&
    (showDone || !done.includes(item.id)) &&
    `${item.title} ${item.category} ${item.guide}`.toLowerCase().includes(query.toLowerCase().trim())
  ), [category, query, done, showDone]);
  const active = LEARNING_ACTIVITIES.find(item => item.id === selected);
  const toggle = (id: string) => setDone(previous => previous.includes(id) ? previous.filter(x => x !== id) : [...previous, id]);
  const exportText = () => LEARNING_ACTIVITIES.filter(item => done.includes(item.id) || notes[item.id]?.trim()).map(item =>
    `${done.includes(item.id) ? "[x]" : "[ ]"} ${item.category}: ${item.title}\n${notes[item.id] ?? ""}`
  ).join("\n\n");
  const clear = () => {
    if (!window.confirm("Clear all 50 activity checkmarks and private notes from this page? Downloaded backups will remain on your device.")) return;
    guardRef.current.invalidate();
    setDone([]); setNotes({}); setSelected(null); setPassword("");
    setNotice("Activity progress cleared from this page. Any previously downloaded backup files remain on your device.");
  };
  const exportEncrypted = async () => {
    if (backupBusy || password.length < 12 || document.hidden) return;
    const guard = guardRef.current;
    const ticket = guard.begin();
    const passphrase = password;
    setPassword(""); setBackupBusy(true); setNotice("");
    try {
      const encrypted = await encryptBackup(serialiseActivitySnapshot(done, notes), passphrase, "deen-activities");
      if (!guard.isCurrent(ticket, !document.hidden)) return;
      const url = URL.createObjectURL(new Blob([encrypted], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "zakaria-deen-activities.encrypted.json";
      document.body.appendChild(link);
      try { link.click(); } finally { link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
      setNotice("Encrypted backup downloaded. Keep the password and file safe: neither is stored by Zakaria AI.");
    } catch (error) {
      if (guard.isCurrent(ticket, !document.hidden)) setNotice(error instanceof Error ? error.message : "Could not create encrypted backup.");
    } finally { if (guard.isCurrent(ticket, true)) setBackupBusy(false); }
  };
  const importEncrypted = async (file?: File) => {
    if (backupBusy || !file || password.length < 12 || document.hidden) return;
    const guard = guardRef.current;
    const ticket = guard.begin();
    const passphrase = password;
    setPassword(""); setBackupBusy(true); setNotice("");
    try {
      if (file.size > 80_000) throw new Error("Encrypted activity file exceeds the permitted size.");
      const raw = await file.text();
      if (!guard.isCurrent(ticket, !document.hidden)) return;
      if (raw.length > 80_000 || !isEncryptedBackup(raw)) throw new Error("Only Zakaria AI encrypted backup files are accepted.");
      const decrypted = await decryptBackup(raw, passphrase, "deen-activities");
      if (!guard.isCurrent(ticket, !document.hidden)) return;
      const snapshot = parseActivitySnapshot(decrypted);
      const filled = Object.keys(snapshot.notes).length;
      if (!window.confirm(`Replace the current activity progress with ${snapshot.completed.length} completed items and ${filled} notes from this encrypted backup?`)) return;
      if (!guard.isCurrent(ticket, !document.hidden)) return;
      setDone(snapshot.completed);
      setNotes(snapshot.notes);
      setSelected(null);
      setNotice("Encrypted activity backup restored into this page. It was not uploaded or independently checked for Islamic accuracy.");
    } catch (error) {
      if (guard.isCurrent(ticket, !document.hidden)) setNotice(error instanceof Error ? error.message : "Could not restore the encrypted file.");
    } finally {
      if (guard.isCurrent(ticket, true)) {
        setBackupBusy(false);
        if (fileRef.current) fileRef.current.value = "";
      }
    }
  };
  return <section id="deen-activity-hub" aria-labelledby="deen-activity-title" style={{ margin: "1.5rem 0", padding: "1rem", border: "1px solid #8a9c91", borderRadius: "12px" }}>
    <h2 id="deen-activity-title">50 guided Deen learning activities</h2>
    <p>Explore 50 topic-specific, self-directed learning exercises across five areas. This is an educational planner, not verified religious guidance, scholarly certification or a fatwa. Your notes stay in this page unless you explicitly export them.</p>
    <p role="status">{done.length} of {LEARNING_ACTIVITIES.length} activities marked complete</p>
    <label>Choose area <select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(x => <option key={x} value={x}>{x}</option>)}</select></label>{" "}
    <label>Find activity <input value={query} maxLength={80} onChange={e => setQuery(e.target.value)} placeholder="Search activities or instructions" /></label>
    <label style={{ display: "block", marginBlock: ".6rem" }}><input type="checkbox" checked={showDone} onChange={e => setShowDone(e.target.checked)} /> Show completed activities</label>
    <p>{visible.length} matching activities</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: ".5rem", maxHeight: "420px", overflowY: "auto" }}>
      {visible.map(item => <div key={item.id} style={{ border: "1px solid #b6c3ba", borderRadius: "8px", padding: ".6rem" }}>
        <label><input type="checkbox" checked={done.includes(item.id)} onChange={() => toggle(item.id)} /> {item.title}</label>
        <p style={{ fontSize: ".85rem", margin: ".3rem 0" }}>{item.category}</p>
        <button type="button" onClick={() => setSelected(current => current === item.id ? null : item.id)} aria-expanded={selected === item.id} aria-controls={selected === item.id ? "deen-selected-activity" : undefined}>{selected === item.id ? "Close notes" : "Open activity"}</button>
      </div>)}
    </div>
    {active && <div id="deen-selected-activity" style={{ marginBlock: "1rem", padding: ".8rem", border: "1px solid #8a9c91", borderRadius: "8px" }}>
      <h3>{active.title}</h3><p>{active.guide}</p>
      <label htmlFor="activity-note">Private notes for this activity</label>
      <textarea id="activity-note" rows={3} maxLength={500} style={{ display: "block", width: "100%", maxWidth: "40rem" }} value={notes[active.id] ?? ""} onChange={e => setNotes(prev => ({ ...prev, [active.id]: e.target.value }))} />
      <button type="button" onClick={() => toggle(active.id)}>{done.includes(active.id) ? "Mark not completed" : "Mark completed"}</button>{" "}
      <button type="button" onClick={() => setSelected(null)}>Close activity</button>{" "}
      <button type="button" onClick={() => {
        const draft = formatActivityScholarQuestion(active.id, notes[active.id] ?? "");
        if (!navigator.clipboard?.writeText || !window.isSecureContext) {
          setNotice("Secure clipboard is unavailable. Your private question was not sent anywhere."); return;
        }
        void navigator.clipboard.writeText(draft).then(() => setNotice("Unverified question draft copied. Remove private details before sharing with a qualified scholar.")).catch(() => setNotice("Could not copy the scholar question."));
      }}>Copy question for a qualified scholar</button>
    </div>}
    <p><button type="button" onClick={() => { const text = exportText(); if (text && navigator.clipboard?.writeText && window.isSecureContext) void navigator.clipboard.writeText(text).then(() => setNotice("Personal, unverified summary copied to clipboard.")).catch(() => setNotice("Clipboard unavailable.")); else setNotice("Secure clipboard unavailable or no entries selected."); }} disabled={!done.length && !Object.values(notes).some(x => x.trim())}>Copy my activity summary</button>{" "}
    <button type="button" onClick={clear}>Clear my activity data</button></p>
    <fieldset style={{ marginBlock: "1rem" }}><legend>Optional encrypted progress backup</legend>
      <p>Keep your 50 activity checkmarks and notes in a password-encrypted JSON file. Nothing is uploaded or stored by Zakaria AI. Losing your password means you cannot restore the backup.</p>
      <label htmlFor="activity-backup-password">Private backup password (12–256 characters)</label>
      <input id="activity-backup-password" type="password" autoComplete="new-password" minLength={12} maxLength={256} value={password} onChange={e => setPassword(e.target.value)} disabled={backupBusy} />
      <p><button type="button" disabled={backupBusy || password.length < 12} onClick={() => void exportEncrypted()}>Encrypt &amp; download progress</button></p>
      <label htmlFor="activity-backup-import">Restore an encrypted activity backup (.json)</label>{" "}
      <input id="activity-backup-import" ref={fileRef} type="file" accept="application/json,.json" disabled={backupBusy || password.length < 12} onChange={e => void importEncrypted(e.target.files?.[0])} />
    </fieldset>
    {notice && <p role="status" aria-live="polite">{notice}</p>}
    <small>Without export, refresh or close clears your activity progress. Downloaded backups may remain in your Downloads folder; clearing this page does not erase them. Copied summaries can remain on your device clipboard. Completion does not mean a source or scholar verified your work.</small>
  </section>;
}
