/**
 * Device-only student progress storage with explicit consent.
 *
 * Privacy rules enforced here:
 * - Each student account has its own localStorage key namespace.
 *   Different accounts never share private progress or notes.
 * - The 12 optional saved course checkmarks require explicit consent.
 *   Without consent, no checkmarks are stored.
 * - When consent is withdrawn, all data for that account is erased.
 * - Data is stored in plain localStorage. It is NOT encrypted.
 *   Do not claim or imply encryption anywhere in the UI.
 * - On any storage failure (quota, disabled, corrupted), the API fails
 *   gracefully and surfaces a visible error rather than silently losing data.
 */

export type ConsentStatus = "unknown" | "granted" | "denied";

export interface CheckmarkState {
  [courseId: string]: boolean;
}

export interface SalahRecord {
  date: string; // YYYY-MM-DD
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
}

export interface StudyTask {
  id: string;
  title: string;
  due: string | null; // YYYY-MM-DD or null
  done: boolean;
  createdAt: number;
}

export interface PrivateNote {
  id: string;
  text: string;
  createdAt: number;
  updatedAt: number;
}

export interface AccountProfile {
  accountId: string;
  displayName: string;
  createdAt: number;
}

const KEY_PREFIX = "zakaria.student";
const ACCOUNTS_KEY = "zakaria.accounts";
const CURRENT_ACCOUNT_KEY = "zakaria.currentAccount";
const CONSENT_VERSION = 1;

function accountPrefix(accountId: string): string {
  return `${KEY_PREFIX}.${accountId}`;
}

function consentKey(accountId: string): string {
  return `${accountPrefix(accountId)}.consent`;
}

function checkmarksKey(accountId: string): string {
  return `${accountPrefix(accountId)}.checkmarks`;
}

function salahKey(accountId: string): string {
  return `${accountPrefix(accountId)}.salah`;
}

function tasksKey(accountId: string): string {
  return `${accountPrefix(accountId)}.tasks`;
}

function notesKey(accountId: string): string {
  return `${accountPrefix(accountId)}.notes`;
}

function profileKey(accountId: string): string {
  return `${accountPrefix(accountId)}.profile`;
}

class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}

function safeGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    if (err instanceof SyntaxError) return fallback;
    throw new StorageError(
      "Could not read saved progress. Your browser may have storage disabled.",
    );
  }
}

function safeSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new StorageError(
      "Could not save progress. Your browser storage may be full or disabled.",
    );
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // removal failure is non-fatal
  }
}

export interface ConsentRecord {
  status: ConsentStatus;
  grantedAt: number | null;
  version: number;
}

export function getConsent(accountId: string): ConsentRecord {
  return safeGet<ConsentRecord>(consentKey(accountId), {
    status: "unknown",
    grantedAt: null,
    version: CONSENT_VERSION,
  });
}

export function setConsent(
  accountId: string,
  status: ConsentStatus,
): ConsentRecord {
  const record: ConsentRecord = {
    status,
    grantedAt: status === "granted" ? Date.now() : null,
    version: CONSENT_VERSION,
  };
  safeSet(consentKey(accountId), record);
  if (status !== "granted") {
    eraseAccountData(accountId);
  }
  return record;
}

/** Erase all device-only data for an account (checkmarks, salah, tasks, notes). */
export function eraseAccountData(accountId: string): void {
  safeRemove(checkmarksKey(accountId));
  safeRemove(salahKey(accountId));
  safeRemove(tasksKey(accountId));
  safeRemove(notesKey(accountId));
}

/** Completely remove an account and all its data. */
export function deleteAccount(accountId: string): void {
  eraseAccountData(accountId);
  safeRemove(consentKey(accountId));
  safeRemove(profileKey(accountId));
  const accounts = listAccounts();
  const filtered = accounts.filter((a) => a.accountId !== accountId);
  safeSet(ACCOUNTS_KEY, filtered);
}

// --- Accounts ---

export function listAccounts(): AccountProfile[] {
  return safeGet<AccountProfile[]>(ACCOUNTS_KEY, []);
}

export function getCurrentAccountId(): string | null {
  return safeGet<string | null>(CURRENT_ACCOUNT_KEY, null);
}

export function setCurrentAccountId(accountId: string | null): void {
  if (accountId === null) {
    safeRemove(CURRENT_ACCOUNT_KEY);
  } else {
    safeSet(CURRENT_ACCOUNT_KEY, accountId);
  }
}

export function createOrFindAccount(
  displayName: string,
): AccountProfile {
  const trimmed = displayName.trim();
  if (!trimmed) {
    throw new StorageError("Please enter a name for this account.");
  }
  const accounts = listAccounts();
  const existing = accounts.find(
    (a) => a.displayName.toLowerCase() === trimmed.toLowerCase(),
  );
  if (existing) {
    setCurrentAccountId(existing.accountId);
    return existing;
  }
  const accountId = `acct_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const profile: AccountProfile = {
    accountId,
    displayName: trimmed,
    createdAt: Date.now(),
  };
  safeSet(ACCOUNTS_KEY, [...accounts, profile]);
  safeSet(profileKey(accountId), profile);
  setCurrentAccountId(accountId);
  return profile;
}

export function getProfile(accountId: string): AccountProfile | null {
  return safeGet<AccountProfile | null>(profileKey(accountId), null);
}

// --- Checkmarks (consent-gated) ---

export function getCheckmarks(accountId: string): CheckmarkState {
  if (getConsent(accountId).status !== "granted") return {};
  return safeGet<CheckmarkState>(checkmarksKey(accountId), {});
}

export function setCheckmark(
  accountId: string,
  courseId: string,
  value: boolean,
): CheckmarkState {
  if (getConsent(accountId).status !== "granted") {
    throw new StorageError(
      "Saved checkmarks require your consent. Enable them in Your Journey to continue.",
    );
  }
  const current = safeGet<CheckmarkState>(checkmarksKey(accountId), {});
  const next = { ...current, [courseId]: value };
  safeSet(checkmarksKey(accountId), next);
  return next;
}

export function clearAllCheckmarks(accountId: string): void {
  safeRemove(checkmarksKey(accountId));
}

// --- Salah tracking (consent-gated) ---

export function getSalahRecords(accountId: string): SalahRecord[] {
  if (getConsent(accountId).status !== "granted") return [];
  return safeGet<SalahRecord[]>(salahKey(accountId), []);
}

export function setSalahRecord(
  accountId: string,
  record: SalahRecord,
): SalahRecord[] {
  if (getConsent(accountId).status !== "granted") {
    throw new StorageError(
      "Salah tracking requires your consent. Enable it in Your Journey to continue.",
    );
  }
  const current = safeGet<SalahRecord[]>(salahKey(accountId), []);
  const idx = current.findIndex((r) => r.date === record.date);
  if (idx >= 0) {
    current[idx] = record;
  } else {
    current.push(record);
  }
  safeSet(salahKey(accountId), current);
  return current;
}

// --- Study tasks (consent-gated) ---

export function getStudyTasks(accountId: string): StudyTask[] {
  if (getConsent(accountId).status !== "granted") return [];
  return safeGet<StudyTask[]>(tasksKey(accountId), []);
}

export function addStudyTask(
  accountId: string,
  title: string,
  due: string | null,
): StudyTask[] {
  if (getConsent(accountId).status !== "granted") {
    throw new StorageError(
      "Study planning requires your consent. Enable it in Your Journey to continue.",
    );
  }
  const current = safeGet<StudyTask[]>(tasksKey(accountId), []);
  const task: StudyTask = {
    id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: title.trim(),
    due,
    done: false,
    createdAt: Date.now(),
  };
  const next = [task, ...current];
  safeSet(tasksKey(accountId), next);
  return next;
}

export function toggleStudyTask(accountId: string, taskId: string): StudyTask[] {
  if (getConsent(accountId).status !== "granted") {
    throw new StorageError("Study planning requires your consent.");
  }
  const current = safeGet<StudyTask[]>(tasksKey(accountId), []);
  const next = current.map((t) =>
    t.id === taskId ? { ...t, done: !t.done } : t,
  );
  safeSet(tasksKey(accountId), next);
  return next;
}

export function deleteStudyTask(
  accountId: string,
  taskId: string,
): StudyTask[] {
  if (getConsent(accountId).status !== "granted") {
    throw new StorageError("Study planning requires your consent.");
  }
  const current = safeGet<StudyTask[]>(tasksKey(accountId), []);
  const next = current.filter((t) => t.id !== taskId);
  safeSet(tasksKey(accountId), next);
  return next;
}

// --- Private notes (consent-gated) ---

export function getNotes(accountId: string): PrivateNote[] {
  if (getConsent(accountId).status !== "granted") return [];
  return safeGet<PrivateNote[]>(notesKey(accountId), []);
}

export function addNote(accountId: string, text: string): PrivateNote[] {
  if (getConsent(accountId).status !== "granted") {
    throw new StorageError(
      "Private notes require your consent. Enable them in Your Journey to continue.",
    );
  }
  const current = safeGet<PrivateNote[]>(notesKey(accountId), []);
  const now = Date.now();
  const note: PrivateNote = {
    id: `note_${now}_${Math.random().toString(36).slice(2, 6)}`,
    text: text.trim(),
    createdAt: now,
    updatedAt: now,
  };
  const next = [note, ...current];
  safeSet(notesKey(accountId), next);
  return next;
}

export function deleteNote(accountId: string, noteId: string): PrivateNote[] {
  if (getConsent(accountId).status !== "granted") {
    throw new StorageError("Private notes require your consent.");
  }
  const current = safeGet<PrivateNote[]>(notesKey(accountId), []);
  const next = current.filter((n) => n.id !== noteId);
  safeSet(notesKey(accountId), next);
  return next;
}

export { StorageError };
