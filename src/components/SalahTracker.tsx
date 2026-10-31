import { useEffect, useRef, useState } from 'react';
import { encryptBackup, decryptBackup, isEncryptedBackup } from '../features/private-backup-crypto';
import { createPrivateArchiveGuard } from '../features/private-archive-guard';
import { emptySalahLedger, londonDay, parseSalahLedger, recentLondonDays, salahStorageKey, serialiseSalahLedger, trackedCount, updateSalahLedger, type SalahId, type SalahLedger } from '../features/salah-tracker/ledger';

const PRAYERS: { id: SalahId; name: string }[] = [
  { id: 'fajr', name: 'Fajr' }, { id: 'dhuhr', name: 'Dhuhr' }, { id: 'asr', name: 'Asr' },
  { id: 'maghrib', name: 'Maghrib' }, { id: 'isha', name: 'Isha' }
];

function fromStorage(key: string): SalahLedger | null {
  try {
    const existing = window.localStorage.getItem(key);
    const parsed = parseSalahLedger(existing);
    if (parsed && existing !== JSON.stringify(parsed)) window.localStorage.setItem(key, JSON.stringify(parsed));
    return parsed;
  } catch { return null; }
}
function presentDay(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Rendered with a React key tied to the authenticated user to prevent cross-account state flashes. */
export function SalahTracker({ accountId }: { accountId: string | null }) {
  const [key] = useState(() => { try { return salahStorageKey(accountId); } catch { return ''; } });
  const [ledger, setLedger] = useState<SalahLedger | null>(() => key ? fromStorage(key) : null);
  const [today, setToday] = useState(() => londonDay(new Date()));
  const [selected, setSelected] = useState(() => londonDay(new Date()));
  const [notice, setNotice] = useState('');
  const [backupPassword, setBackupPassword] = useState('');
  const [backupBusy, setBackupBusy] = useState(false);
  const importFileRef = useRef<HTMLInputElement>(null);
  const operationGuardRef = useRef(createPrivateArchiveGuard());
  useEffect(() => {
    // Development Strict Mode may replay mount effects. Recreate the guard.
    operationGuardRef.current = createPrivateArchiveGuard();
    const hide = () => { if (document.hidden) { operationGuardRef.current.invalidate(); setBackupPassword(''); setBackupBusy(false); } };
    const exit = () => { operationGuardRef.current.invalidate(); setBackupPassword(''); setBackupBusy(false); };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', exit);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', exit);
      operationGuardRef.current.dispose();
    };
  }, []);
  const days = recentLondonDays(new Date());

  useEffect(() => {
    const refresh = () => {
      const nextDay = londonDay(new Date());
      setToday(previous => {
        if (previous !== nextDay) setSelected(nextDay);
        return nextDay;
      });
      // Expired records are pruned on re-open or the next date refresh.
      // Never write an unencrypted record until tracking was explicitly enabled.
      if (key) {
        const raw = fromStorage(key);
        if (raw) {
          try { window.localStorage.setItem(key, serialiseSalahLedger(raw)); } catch { /* Display remains usable. */ }
        }
        setLedger(raw);
      }
    };
    const timer = window.setInterval(refresh, 60_000);
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === window.localStorage && (event.key === key || event.key === null)) {
        setLedger(key ? fromStorage(key) : null);
        setNotice('Local Salah records changed in another tab.');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => { window.clearInterval(timer); window.removeEventListener('storage', onStorage); };
  }, [key]);

  const persist = (next: SalahLedger) => {
    try {
      if (!key) throw new Error('Account unavailable');
      window.localStorage.setItem(key, serialiseSalahLedger(next));
      setLedger(next);
      setNotice('Saved on this browser only.');
    } catch { setNotice('Local saving is unavailable. Your checkmark was not saved.'); }
  };
  const enable = () => persist(emptySalahLedger());
  const toggle = (id: SalahId, checked: boolean) => {
    if (!ledger) return;
    try { persist(updateSalahLedger(ledger, selected, id, checked)); }
    catch { setNotice('Could not change the selected record.'); }
  };
  const clear = () => {
    if (!window.confirm('Permanently delete this account’s local Salah record on this browser and turn off tracking?')) return;
    try {
      if (!key) throw new Error('Account unavailable');
      operationGuardRef.current.invalidate();
      setBackupPassword('');
      window.localStorage.removeItem(key);
      setLedger(null);
      setNotice('Local Salah tracking disabled and this browser’s record deleted.');
    } catch { setNotice('Could not delete the browser record. Try again in browser settings.'); }
  };

  const exportEncrypted = async () => {
    if (!ledger || backupBusy || backupPassword.length < 12 || document.hidden) return;
    setBackupBusy(true);
    setNotice('');
    const guard = operationGuardRef.current;
    const ticket = guard.begin();
    const password = backupPassword;
    setBackupPassword('');
    try {
      const encrypted = await encryptBackup(serialiseSalahLedger(ledger), password, 'salah-record');
      if (!guard.isCurrent(ticket, !document.hidden)) return;
      const url = URL.createObjectURL(new Blob([encrypted], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'zakaria-private-salah.encrypted.json';
      document.body.appendChild(anchor);
      try { anchor.click(); } finally {
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setNotice('Encrypted Salah record downloaded. Its password cannot be recovered; keep the file private.');
    } catch {
      if (guard.isCurrent(ticket, !document.hidden)) setNotice('Could not encrypt the record. Secure browser encryption is required.');
    } finally { if (guard.isCurrent(ticket, true)) setBackupBusy(false); }
  };
  const importEncrypted = async (file?: File) => {
    if (!ledger || !file || backupBusy || backupPassword.length < 12 || document.hidden) return;
    setBackupBusy(true);
    setNotice('');
    const guard = operationGuardRef.current;
    const ticket = guard.begin();
    const password = backupPassword;
    setBackupPassword('');
    try {
      if (file.size > 16 * 1024) throw new Error('File is too large.');
      const raw = await file.text();
      if (!guard.isCurrent(ticket, !document.hidden)) return;
      if (raw.length > 16 * 1024 || !isEncryptedBackup(raw)) throw new Error('Choose an encrypted Salah-record backup. Plain JSON is not accepted.');
      const decoded = await decryptBackup(raw, password, 'salah-record');
      if (!guard.isCurrent(ticket, !document.hidden)) return;
      const restored = parseSalahLedger(decoded);
      if (!restored) throw new Error('The backup does not contain a valid Salah record.');
      const count = Object.values(restored.days).reduce((sum, ids) => sum + ids.length, 0);
      if (!window.confirm(`Replace this device's current Salah record with ${count} checkmarks from the encrypted file? Only the last seven days will be imported.`)) return;
      if (!guard.isCurrent(ticket, !document.hidden)) return;
      persist(restored);
    } catch (error) {
      if (guard.isCurrent(ticket, !document.hidden)) setNotice(error instanceof Error ? error.message : 'Could not open the encrypted backup.');
    } finally { if (guard.isCurrent(ticket, true)) { setBackupBusy(false); if (importFileRef.current) importFileRef.current.value = ''; } }
  };

  return <section className="salah-tracker" id="salah-tracker" aria-labelledby="salah-tracker-title">
    <div className="salah-tracker-inner">
      <p className="daily-deen-eyebrow">Optional personal practice</p>
      <h2 id="salah-tracker-title">My Salah record</h2>
      <p>Privately tick prayers you choose to remember. This is a personal note, not a judgement of worship, a prayer timetable, or a mosque attendance record.</p>
      {!ledger ? <div className="salah-tracker-intro">
        <p>Off by default. If enabled, the tracker shows the last seven London calendar days, separate for each signed-in account. Older entries are pruned when you next use the tracker. Records are not encrypted on a shared device and are never sent to Zakaria AI servers.</p>
        <button type="button" onClick={enable} disabled={!key}>Enable private Salah record</button>
      </div> : <div className="salah-tracker-active">
        <div className="salah-tracker-days" role="group" aria-label="Choose a day from the last seven days">
          {days.map(day => <button type="button" key={day} aria-pressed={selected === day}
            className={selected === day ? 'selected' : ''} onClick={() => setSelected(day)}>
            <span>{day === today ? 'Today' : presentDay(day)}</span>
            <small>{trackedCount(ledger, day)} / 5 recorded</small>
          </button>)}
        </div>
        <fieldset className="salah-tracker-prayers"><legend>{selected === today ? 'Today' : presentDay(selected)} — your checkmarks</legend>
          {PRAYERS.map(prayer => <label key={prayer.id}>
            <input type="checkbox" checked={(ledger.days[selected] ?? []).includes(prayer.id)}
              onChange={event => toggle(prayer.id, event.target.checked)}/>
            <span>{prayer.name}</span>
          </label>)}
        </fieldset>
        <p className="salah-tracker-muted">Unticked does not mean missed. A private log can be incomplete. No streaks, rankings or automatic religious conclusions.</p>
        <div className="salah-tracker-backup">
          <h3>Encrypted private backup</h3>
          <p>Save or restore this week's checkmarks using a password. Nothing is uploaded. Exports are separate files; deleting local records does not delete previously downloaded copies.</p>
          <label htmlFor="salah-backup-password">Backup password (12–256 characters)</label>
          <input id="salah-backup-password" type="password" minLength={12} maxLength={256}
            autoComplete="new-password" value={backupPassword} onChange={event => setBackupPassword(event.target.value)}
            placeholder="Enter your backup password" disabled={backupBusy} />
          <div className="salah-tracker-backup-buttons">
            <button type="button" disabled={backupBusy || backupPassword.length < 12} onClick={() => void exportEncrypted()}>Encrypt &amp; download</button>
            <label htmlFor="salah-backup-import">Restore encrypted backup (.json)</label>
            <input id="salah-backup-import" ref={importFileRef} type="file" accept="application/json,.json"
              disabled={backupBusy || backupPassword.length < 12} onChange={event => void importEncrypted(event.target.files?.[0])} />
          </div>
          <p className="salah-tracker-muted">Import replaces the local record only after you confirm. Losing the password means the file cannot be decrypted.</p>
        </div>
        <button type="button" className="salah-tracker-clear" onClick={clear}>Delete this device's records &amp; turn off</button>
      </div>}
      <p className="salah-tracker-muted">For actual Jamaat or Jumu'ah times, refer to the mosque's independently verified timetable. This tracker records five daily prayer names; it does not assess Jumu'ah attendance, religious obligations or rulings.</p>
      {notice && <p role="status" className="salah-tracker-notice">{notice}</p>}
    </div>
  </section>;
}
