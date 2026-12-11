import type { StudentTrack } from "../student/study-hub";

/**
 * Browser-only, opt-in practice checkmarks. Do NOT store personal notes, Quran
 * selections, reflections, flashcard responses, chat, Salah times, or accounts.
 * LocalStorage is not encrypted; this is not server-side account isolation.
 */
export const STUDY_PROGRESS_KEY = "zakaria-ai.student-progress.v1";
export const MAX_PROGRESS_STORAGE_LENGTH = 1200;
export const STUDY_PROGRESS_TRACKS: readonly StudentTrack[] = ["hifz", "alim", "sanatayn", "foundations"];
export type PracticeChecks = Record<StudentTrack, boolean[]>;

export type SavedPracticeProgress = {
  version: 1;
  consent: true;
  savedAt: number;
  courses: PracticeChecks;
};
export type ProgressStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function progressKeyForAccount(accountId: string | null): string {
  if (accountId === null) return STUDY_PROGRESS_KEY + ".guest";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accountId)) {
    throw new Error("Invalid account identity for device-only study progress.");
  }
  return STUDY_PROGRESS_KEY + ".account." + accountId.toLowerCase();
}

export function emptyPracticeChecks(): PracticeChecks {
  return { hifz: [false, false, false], alim: [false, false, false],
    sanatayn: [false, false, false], foundations: [false, false, false] };
}

export function normalizePracticeChecks(value: unknown): PracticeChecks | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (Object.keys(record).length !== STUDY_PROGRESS_TRACKS.length) return null;
  const result = emptyPracticeChecks();
  for (const track of STUDY_PROGRESS_TRACKS) {
    // Do not accept inherited checklist values: only explicit own fields are
    // valid, even when an untrusted caller supplies a custom prototype.
    if (!Object.prototype.hasOwnProperty.call(record, track)) return null;
    const checks = record[track];
    if (!Array.isArray(checks) || checks.length !== 3) return null;
    // Validate indexed storage, not a caller-controlled iterator. Sparse slots
    // and inherited indices must not become apparently valid JSON checkmarks.
    for (let index = 0; index < 3; index += 1) {
      if (!Object.prototype.hasOwnProperty.call(checks, index) || typeof checks[index] !== "boolean") return null;
    }
    result[track] = [checks[0], checks[1], checks[2]];
  }
  return result;
}

export function serializePracticeProgress(checks: PracticeChecks, savedAt: number): string {
  const clean = normalizePracticeChecks(checks);
  if (!clean || !Number.isSafeInteger(savedAt) || savedAt <= 0 ||
      savedAt > 8_640_000_000_000_000) throw new Error("Invalid study checkmarks.");
  const raw = JSON.stringify({ version: 1, consent: true, savedAt, courses: clean });
  if (raw.length > MAX_PROGRESS_STORAGE_LENGTH) throw new Error("Study progress exceeds size limit.");
  return raw;
}

export function parsePracticeProgress(raw: string | null): SavedPracticeProgress | null {
  if (!raw || raw.length > MAX_PROGRESS_STORAGE_LENGTH) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const obj = value as Record<string, unknown>;
    if (Object.keys(obj).length !== 4 || obj.version !== 1 || obj.consent !== true ||
        typeof obj.savedAt !== "number" || !Number.isSafeInteger(obj.savedAt) ||
        obj.savedAt <= 0 || obj.savedAt > 8_640_000_000_000_000) return null;
    const courses = normalizePracticeChecks(obj.courses);
    if (!courses) return null;
    return { version: 1, consent: true, savedAt: obj.savedAt, courses };
  } catch { return null; }
}

export function readPracticeProgress(storage: ProgressStore | null, accountId: string | null): SavedPracticeProgress | null {
  try { return parsePracticeProgress(storage?.getItem(progressKeyForAccount(accountId)) ?? null); }
  catch { return null; }
}
export function savePracticeProgress(storage: ProgressStore | null, accountId: string | null,
  checks: PracticeChecks, savedAt: number): boolean {
  if (!storage) return false;
  try {
    const key = progressKeyForAccount(accountId);
    const raw = serializePracticeProgress(checks, savedAt);
    storage.setItem(key, raw);
    // Storage implementations can silently ignore writes. Never tell a student
    // saving succeeded unless the exact bounded, consent-bearing record exists.
    return storage.getItem(key) === raw;
  } catch { return false; }
}
export function forgetPracticeProgress(storage: ProgressStore | null, accountId: string | null): boolean {
  if (!storage) return false;
  try {
    const key = progressKeyForAccount(accountId);
    storage.removeItem(key);
    // This also catches storage shims which silently ignore removal, and
    // avoids falsely telling students that consent withdrawal erased data.
    return storage.getItem(key) === null;
  } catch { return false; }
}
/** Return only explicitly approved practice checkmarks, never private notes. */
export function checksFromCourses(courses: Record<StudentTrack, { completed: boolean[] }>): PracticeChecks {
  return {
    hifz: courses.hifz.completed.slice(),
    alim: courses.alim.completed.slice(),
    sanatayn: courses.sanatayn.completed.slice(),
    foundations: courses.foundations.completed.slice(),
  };
}
export function getPracticeStorage(): ProgressStore | null {
  try { return window.localStorage; } catch { return null; }
}
