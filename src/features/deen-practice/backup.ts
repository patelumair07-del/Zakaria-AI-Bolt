export const DEEN_PRACTICE_BACKUP_FORMAT = "zakaria-deen-practice-backup" as const;
export const DEEN_PRACTICE_BACKUP_SCHEMA_VERSION = 1 as const;
export const DEEN_PRACTICE_BACKUP_MAX_BYTES = 32 * 1024;

export interface DeenPracticeChecklistBackup {
  day: string;
  completed: string[];
}

export interface DeenPracticeDhikrBackup {
  day: string;
  presetId: string;
  count: number;
}

export interface DeenPracticeBackup {
  format: typeof DEEN_PRACTICE_BACKUP_FORMAT;
  schemaVersion: typeof DEEN_PRACTICE_BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  checklist: DeenPracticeChecklistBackup;
  dhikr: DeenPracticeDhikrBackup;
  reflection: string;
}

export interface ParsedDeenPracticeBackup {
  exportedAt: string;
  checklist: DeenPracticeChecklistBackup;
  dhikr: DeenPracticeDhikrBackup;
  reflection: string;
}

const CHECKLIST_IDS = new Set(["prayer", "quran", "dhikr", "kindness", "dua"]);
const DHIKR_PRESET_IDS = new Set(["subhanallah", "alhamdulillah", "allahuakbar", "istighfar"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCanonicalDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return candidate.getUTCFullYear() === year
    && candidate.getUTCMonth() === month - 1
    && candidate.getUTCDate() === day;
}

function assertValid(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/**
 * Parse an exported local practice backup without mutating local storage.
 * The backup never contains account tokens or server-held conversation data.
 */
export function parseDeenPracticeBackup(raw: string): ParsedDeenPracticeBackup {
  assertValid(typeof raw === "string", "Choose a valid Zakaria AI backup file.");
  assertValid(new TextEncoder().encode(raw).byteLength <= DEEN_PRACTICE_BACKUP_MAX_BYTES, "This backup is too large. Choose a file no larger than 32 KB.");

  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error("This file is not valid JSON. Choose a Zakaria AI practice backup."); }
  assertValid(isRecord(parsed), "This file does not contain a valid Zakaria AI backup.");
  assertValid(parsed.format === DEEN_PRACTICE_BACKUP_FORMAT, "This backup was not created by Zakaria AI practice tools.");
  assertValid(parsed.schemaVersion === DEEN_PRACTICE_BACKUP_SCHEMA_VERSION, "This backup version is not supported by this app.");
  assertValid(typeof parsed.exportedAt === "string" && Number.isFinite(Date.parse(parsed.exportedAt)), "The backup timestamp is missing or invalid.");
  assertValid(isRecord(parsed.checklist), "The backup checklist is missing or invalid.");
  assertValid(isRecord(parsed.dhikr), "The backup dhikr counter is missing or invalid.");

  const checklist = parsed.checklist;
  assertValid(isCanonicalDay(checklist.day), "The backup checklist date is invalid.");
  assertValid(Array.isArray(checklist.completed) && checklist.completed.length <= CHECKLIST_IDS.size, "The backup checklist items are invalid.");
  assertValid(checklist.completed.every((item) => typeof item === "string" && CHECKLIST_IDS.has(item)), "The backup contains an unknown checklist item.");
  assertValid(new Set(checklist.completed).size === checklist.completed.length, "The backup contains duplicate checklist items.");

  const dhikr = parsed.dhikr;
  assertValid(isCanonicalDay(dhikr.day), "The backup dhikr date is invalid.");
  assertValid(typeof dhikr.presetId === "string" && DHIKR_PRESET_IDS.has(dhikr.presetId), "The backup contains an unknown dhikr selection.");
  assertValid(Number.isSafeInteger(dhikr.count) && Number(dhikr.count) >= 0 && Number(dhikr.count) <= 99_999, "The backup dhikr count is outside the supported range.");
  assertValid(typeof parsed.reflection === "string" && parsed.reflection.length <= 1500, "The backup reflection is invalid or too long.");

  return {
    exportedAt: parsed.exportedAt,
    checklist: { day: checklist.day, completed: [...checklist.completed] as string[] },
    dhikr: { day: dhikr.day, presetId: dhikr.presetId as string, count: Number(dhikr.count) },
    reflection: parsed.reflection,
  };
}

export function createDeenPracticeBackup(input: Omit<DeenPracticeBackup, "format" | "schemaVersion" | "exportedAt">, exportedAt = new Date().toISOString()): DeenPracticeBackup {
  const candidate: DeenPracticeBackup = {
    format: DEEN_PRACTICE_BACKUP_FORMAT,
    schemaVersion: DEEN_PRACTICE_BACKUP_SCHEMA_VERSION,
    exportedAt,
    checklist: { day: input.checklist.day, completed: [...input.checklist.completed] },
    dhikr: { ...input.dhikr },
    reflection: input.reflection,
  };
  // Use the same validation boundary for data being exported and imported.
  parseDeenPracticeBackup(JSON.stringify(candidate));
  return candidate;
}
