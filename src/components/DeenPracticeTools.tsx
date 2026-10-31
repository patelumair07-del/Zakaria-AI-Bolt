import { useEffect, useMemo, useRef, useState } from "react";
import { createDeenPracticeBackup, parseDeenPracticeBackup, type ParsedDeenPracticeBackup } from "../features/deen-practice/backup";
import { readPreviousReflection, syncReflectionStorage, PRACTICE_REFLECTION_STORAGE_KEY } from "../features/deen-practice/reflection-storage";
import { attachPrivatePageLifecycle } from "../features/privacy/page-lifecycle";

type DhikrPreset = { id: string; label: string; arabic: string; transliteration: string; meaning: string; target: number };
const PRESETS: DhikrPreset[] = [
  { id: "subhanallah", label: "SubhanAllah", arabic: "سُبْحَانَ اللَّهِ", transliteration: "SubḥānAllāh", meaning: "Glory be to Allah", target: 33 },
  { id: "alhamdulillah", label: "Alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ", transliteration: "Alḥamdulillāh", meaning: "All praise is for Allah", target: 33 },
  { id: "allahuakbar", label: "Allahu Akbar", arabic: "اللَّهُ أَكْبَرُ", transliteration: "Allāhu akbar", meaning: "Allah is the Greatest", target: 34 },
  { id: "istighfar", label: "Astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ", transliteration: "Astaghfirullāh", meaning: "I seek Allah's forgiveness", target: 100 },
];
const TASKS = [
  { id: "prayer", label: "Pray the obligatory prayers" },
  { id: "quran", label: "Read or listen to some Qur’an" },
  { id: "dhikr", label: "Make time for dhikr" },
  { id: "kindness", label: "Do one act of kindness" },
  { id: "dua", label: "Make du‘a and reflect" },
] as const;
const CHECKLIST_KEY = "zakaria-deen-checklist-v1";
const DHIKR_KEY = "zakaria-dhikr-v1";
const REFLECTION_KEY = PRACTICE_REFLECTION_STORAGE_KEY;
function reflectionStore() { try { return window.localStorage; } catch { return null; } }
function dayKey(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function safeRead<T>(key: string, fallback: T): T {
  try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function safeWrite(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
type ChecklistState = { day: string; completed: string[] };
type DhikrState = { day: string; presetId: string; count: number };

export function DeenPracticeTools() {
  const today = dayKey();
  const [checklist, setChecklist] = useState<ChecklistState>(() => {
    const saved = safeRead<unknown>(CHECKLIST_KEY, { day: today, completed: [] });
    if (typeof saved !== "object" || saved === null || Array.isArray(saved)) return { day: today, completed: [] };
    const candidate = saved as Partial<ChecklistState>;
    if (candidate.day !== today || !Array.isArray(candidate.completed)) return { day: today, completed: [] };
    const allowedIds = new Set<string>(TASKS.map((task) => task.id));
    const completed = candidate.completed.filter((id): id is string => typeof id === "string" && allowedIds.has(id));
    return { day: today, completed: [...new Set(completed)] };
  });
  const [dhikr, setDhikr] = useState<DhikrState>(() => {
    const saved = safeRead<unknown>(DHIKR_KEY, { day: today, presetId: PRESETS[0].id, count: 0 });
    if (typeof saved !== "object" || saved === null || Array.isArray(saved)) return { day: today, presetId: PRESETS[0].id, count: 0 };
    const candidate = saved as Partial<DhikrState>;
    return candidate.day === today
      && typeof candidate.presetId === "string"
      && PRESETS.some((preset) => preset.id === candidate.presetId)
      && Number.isSafeInteger(candidate.count)
      && Number(candidate.count) >= 0
      && Number(candidate.count) <= 99_999
      ? { day: today, presetId: candidate.presetId, count: Number(candidate.count) }
      : { day: today, presetId: PRESETS[0].id, count: 0 };
  });
  // Migrate older automatic plaintext saves into the open session, then erase
  // their legacy browser copy unless the user explicitly opts in to local save.
  const [reflection, setReflection] = useState(() => readPreviousReflection(reflectionStore()));
  const [saveReflectionOnDevice, setSaveReflectionOnDevice] = useState(false);
  const [hadLegacyReflection] = useState(() => Boolean(reflection));
  const leavingRef = useRef(false);
  const saveRef = useRef(false);
  const [storageNotice, setStorageNotice] = useState("");
  const [backupNotice, setBackupNotice] = useState("");
  const [backupError, setBackupError] = useState("");
  const [pendingBackup, setPendingBackup] = useState<ParsedDeenPracticeBackup | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const selectedPreset = useMemo(() => PRESETS.find((p) => p.id === dhikr.presetId) ?? PRESETS[0], [dhikr.presetId]);

  useEffect(() => { if (!safeWrite(CHECKLIST_KEY, checklist)) setStorageNotice("Your browser blocked local saving. Your checklist may not remain after you leave this page."); }, [checklist]);
  useEffect(() => { if (!safeWrite(DHIKR_KEY, dhikr)) setStorageNotice("Your browser blocked local saving. Your counter may not remain after you leave this page."); }, [dhikr]);
  useEffect(() => {
    if (leavingRef.current) return;
    const ok = syncReflectionStorage(reflectionStore(), reflection, saveReflectionOnDevice);
    if (!ok) setStorageNotice("Your browser blocked reflection storage. Your current text is in this open page; any older saved copy may still be on this device. Download a backup or clear browser data if needed.");
  }, [reflection, saveReflectionOnDevice]);
  // Browsers can restore page state from back/forward cache. Never restore an
  // unsaved reflection there. Explicit device saves remain on the device.
  useEffect(() => attachPrivatePageLifecycle(window, () => {
    leavingRef.current = true;
    if (!saveRef.current) setReflection("");
    setPendingBackup(null);
  }), []);
  const setDeviceSaving = (checked: boolean) => {
    saveRef.current = checked;
    setSaveReflectionOnDevice(checked);
    leavingRef.current = false;
    if (!checked) setStorageNotice("Device copy removed where storage permits. Your reflection stays in this open page until you leave or download it.");
  };
  useEffect(() => {
    const checkDate = () => {
      const currentDay = dayKey();
      setChecklist((old) => old.day === currentDay ? old : { day: currentDay, completed: [] });
      setDhikr((old) => old.day === currentDay ? old : { day: currentDay, presetId: old.presetId, count: 0 });
    };
    const interval = window.setInterval(checkDate, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const completedCount = checklist.completed.filter((id) => TASKS.some((task) => task.id === id)).length;
  const toggleTask = (id: string) => setChecklist((old) => ({ ...old, completed: old.completed.includes(id) ? old.completed.filter((item) => item !== id) : [...old.completed, id] }));
  const resetDhikr = () => setDhikr((old) => ({ ...old, count: 0 }));
  const clearReflection = () => {
    setReflection("");
    setDeviceSaving(false);
    syncReflectionStorage(reflectionStore(), "", false);
  };

  const exportPracticeBackup = () => {
    setBackupError("");
    setBackupNotice("");
    try {
      const backup = createDeenPracticeBackup({ checklist, dhikr, reflection });
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `zakaria-deen-practice-${today}.json`;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupNotice("Backup downloaded. It contains your reflection, which may be sensitive; keep the file somewhere private.");
    } catch {
      setBackupError("The backup could not be created. Check that your browser allows downloads and local data is available.");
    }
  };

  const handleBackupFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setBackupError("");
    setBackupNotice("");
    setPendingBackup(null);
    if (!file) return;
    if (file.size > 32 * 1024) {
      setBackupError("This file is too large. Choose a backup no larger than 32 KB.");
      return;
    }
    try {
      const parsed = parseDeenPracticeBackup(await file.text());
      setPendingBackup(parsed);
      setBackupNotice("Backup validated. Nothing has been replaced yet; review the summary below before restoring.");
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : "This backup could not be read.");
    }
  };

  const restorePracticeBackup = () => {
    if (!pendingBackup) return;
    if (!window.confirm("Restore this backup? It will replace the current checklist, dhikr count and reflection saved by these practice tools on this device. The restored checklist and count will be dated today. This does not affect your account or conversations.")) return;
    setChecklist({ day: today, completed: [...pendingBackup.checklist.completed] });
    setDhikr({ day: today, presetId: pendingBackup.dhikr.presetId, count: pendingBackup.dhikr.count });
    setReflection(pendingBackup.reflection);
    setPendingBackup(null);
    setBackupError("");
    setBackupNotice(saveReflectionOnDevice
      ? "Backup restored. The reflection is saved unencrypted to this device because you opted in."
      : "Backup restored. Your reflection is temporary unless you opt in to saving it on this device.");
  };

  const clearAllLocalPracticeData = () => {
    if (!window.confirm("Clear the checklist, dhikr count and private reflection stored by these practice tools on this device? This cannot be undone unless you have a backup.")) return;
    for (const key of [CHECKLIST_KEY, DHIKR_KEY, REFLECTION_KEY]) {
      try { window.localStorage.removeItem(key); } catch { /* State still clears for this session. */ }
    }
    setChecklist({ day: today, completed: [] });
    setDhikr({ day: today, presetId: PRESETS[0].id, count: 0 });
    setReflection("");
    setDeviceSaving(false);
    setPendingBackup(null);
    setBackupError("");
    setBackupNotice("The practice data stored by these tools has been cleared from this browser where storage permits.");
  };

  return <section className="deen-tools-section" id="deen-tools" aria-labelledby="deen-tools-heading">
    <div className="deen-tools-inner">
      <p className="deen-tools-eyebrow">Small, consistent steps</p>
      <h2 id="deen-tools-heading">Your Deen practice tools</h2>
      <p className="deen-tools-intro">Simple personal tools for dhikr, daily intentions and private reflection. These are optional aids, not a measure of your faith.</p>
      <div className="deen-tools-grid">
        <article className="deen-tool-card" aria-labelledby="dhikr-heading">
          <p className="deen-tool-kicker">01 · Remembrance</p><h3 id="dhikr-heading">Dhikr counter</h3>
          <label className="deen-tool-label" htmlFor="dhikr-preset">Choose a dhikr</label>
          <select id="dhikr-preset" value={dhikr.presetId} onChange={(event) => setDhikr((old) => ({ ...old, presetId: event.target.value, count: 0 }))}>
            {PRESETS.map((preset) => <option key={preset.id} value={preset.id}>{preset.label} · target {preset.target}</option>)}
          </select>
          <p className="dhikr-arabic" lang="ar" dir="rtl">{selectedPreset.arabic}</p>
          <p className="dhikr-transliteration">{selectedPreset.transliteration} — {selectedPreset.meaning}</p>
          <div className="dhikr-count" aria-live="polite" aria-atomic="true"><span>{dhikr.count}</span><small>Target: {selectedPreset.target}</small></div>
          <div className="deen-tool-actions"><button type="button" className="deen-tool-primary" onClick={() => setDhikr((old) => ({ ...old, count: Math.min(old.count + 1, 99999) }))} aria-label={`Count one ${selectedPreset.label}`}>+1 Count</button><button type="button" className="deen-tool-secondary" onClick={resetDhikr}>Reset count</button></div>
          <p className="deen-tool-note">The target is a customisable reminder, not a religious ruling. Your count resets each local calendar day.</p>
        </article>
        <article className="deen-tool-card" aria-labelledby="checklist-heading">
          <p className="deen-tool-kicker">02 · Daily intentions</p><h3 id="checklist-heading">My daily checklist</h3>
          <p className="deen-checklist-progress" aria-live="polite">{completedCount} of {TASKS.length} intentions marked today</p>
          <div className="deen-checklist-list">{TASKS.map((task) => <label key={task.id} className="deen-checklist-item"><input type="checkbox" checked={checklist.completed.includes(task.id)} onChange={() => toggleTask(task.id)} /><span>{task.label}</span></label>)}</div>
          <button type="button" className="deen-tool-secondary" onClick={() => setChecklist({ day: today, completed: [] })}>Clear today’s checklist</button>
          <p className="deen-tool-note">This checklist is personal. An unchecked item is not a judgement about you.</p>
        </article>
        <article className="deen-tool-card" aria-labelledby="reflection-heading">
          <p className="deen-tool-kicker">03 · Personal reflection</p><h3 id="reflection-heading">Private reflection</h3>
          <p>Write a thought, intention or du‘a prompt for yourself.</p>
          <label className="deen-tool-label" htmlFor="deen-reflection">Your reflection</label>
          <textarea id="deen-reflection" rows={6} maxLength={1500} value={reflection} onChange={(event) => { leavingRef.current = false; setReflection(event.target.value); }} placeholder="What would you like to reflect on today?" />
          <p className="deen-reflection-count">{reflection.length}/1500 characters · temporary by default; not automatically uploaded</p>
          {hadLegacyReflection && <p className="deen-tool-note" role="status">A reflection from an older version was loaded into this page. Its previously automatic device copy is removed unless you choose to save on this device again.</p>}
          <label className="deen-checklist-item"><input type="checkbox" checked={saveReflectionOnDevice} onChange={(event) => setDeviceSaving(event.target.checked)} /><span>Save this reflection on this device (unencrypted; optional)</span></label>
          <p className="deen-tool-note">If unchecked, this reflection is kept only while you use the page. Switching away from the Deen tools page may discard it. Saved copies can be read by anyone with access to this browser profile.</p>
          <button type="button" className="deen-tool-secondary" onClick={clearReflection}>Clear reflection</button>
          <p className="deen-tool-note">Do not write passwords, identifying details or information that could put you or someone else at risk. This text is not sent to Zakaria Masjid or the AI service.</p>
        </article>
      </div>
      <section className="deen-backup-panel" aria-labelledby="deen-backup-heading">
        <div><h3 id="deen-backup-heading">Back up your practice data</h3><p>Save a private JSON copy of this device’s current checklist, dhikr count and reflection, or restore one on another device. The file is not uploaded to Zakaria AI.</p></div>
        <div className="deen-backup-actions">
          <button type="button" className="deen-tool-primary" onClick={exportPracticeBackup}>Download backup</button>
          <button type="button" className="deen-tool-secondary" onClick={() => backupInputRef.current?.click()}>Choose backup to restore</button>
          <input ref={backupInputRef} className="deen-backup-file-input" type="file" accept="application/json,.json" aria-label="Choose a Zakaria AI practice backup file" tabIndex={-1} onChange={(event) => void handleBackupFile(event)} />
          <button type="button" className="deen-tool-danger" onClick={clearAllLocalPracticeData}>Clear all practice data on this device</button>
        </div>
        {backupNotice && <p className="deen-tools-status" role="status">{backupNotice}</p>}
        {backupError && <p className="deen-tools-error" role="alert">{backupError}</p>}
        {pendingBackup && <div className="deen-backup-preview" aria-labelledby="deen-backup-preview-heading">
          <h4 id="deen-backup-preview-heading">Backup preview</h4>
          <p>Exported {new Date(pendingBackup.exportedAt).toLocaleString()}.</p>
          <ul><li>{pendingBackup.checklist.completed.length} checklist items marked</li><li>{PRESETS.find((preset) => preset.id === pendingBackup.dhikr.presetId)?.label ?? "Dhikr"}: {pendingBackup.dhikr.count} counts</li><li>{pendingBackup.reflection ? `Private reflection included (${pendingBackup.reflection.length} characters)` : "No private reflection included"}</li></ul>
          <p className="deen-tool-note">Restoring replaces these three tool values on this device and dates the checklist/count as today. Account details and saved chats are not included.</p>
          <div className="deen-backup-actions"><button type="button" className="deen-tool-primary" onClick={restorePracticeBackup}>Restore this backup</button><button type="button" className="deen-tool-secondary" onClick={() => { setPendingBackup(null); setBackupNotice("Restore cancelled. Your current data was not changed."); }}>Cancel restore</button></div>
        </div>}
        <p className="deen-tool-note">A backup may contain personal thoughts or religious reflections. Keep it private and do not share it unless you intend to disclose that information.</p>
      </section>
      <p className="deen-tools-privacy">Privacy note: checklist and dhikr counts use browser storage. Reflections are temporary by default and are saved as readable text only if you select the optional device-save checkbox. An exported backup can also contain unencrypted reflections. Anyone with access to this device or browser profile, or with an exported file, may be able to read them.</p>
      <p className="deen-tools-status" role="status" aria-live="polite">{storageNotice}</p>
    </div>
  </section>;
}
