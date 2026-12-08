import { normalizePracticeChecks, type PracticeChecks } from "./progress-storage.ts";

export const STUDY_PROGRESS_BACKUP_FORMAT = "zakaria-ai-study-progress-backup" as const;
export const STUDY_PROGRESS_BACKUP_SCHEMA_VERSION = 1 as const;
export const STUDY_PROGRESS_BACKUP_MAX_BYTES = 4 * 1024;

export interface StudyProgressBackup {
  format: typeof STUDY_PROGRESS_BACKUP_FORMAT;
  schemaVersion: typeof STUDY_PROGRESS_BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  courses: PracticeChecks;
}

export interface ParsedStudyProgressBackup {
  exportedAt: string;
  courses: PracticeChecks;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCanonicalTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 32) return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString() === value;
}

function assertValid(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/**
 * A portable backup contains only the 12 self-ticked course checkmarks.
 * It deliberately excludes account IDs, notes, references, flashcards, chat,
 * Salah data and consent state. Importing is a separate explicit user action.
 */
export function parseStudyProgressBackup(raw: string): ParsedStudyProgressBackup {
  assertValid(typeof raw === "string", "Choose a valid Zakaria AI study backup.");
  assertValid(new TextEncoder().encode(raw).byteLength <= STUDY_PROGRESS_BACKUP_MAX_BYTES,
    "This study backup is too large. Choose a file no larger than 4 KB.");

  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error("This file is not valid JSON. Choose a Zakaria AI study backup."); }

  assertValid(isRecord(parsed), "This file does not contain a valid Zakaria AI study backup.");
  assertValid(Object.keys(parsed).length === 4 &&
    parsed.format === STUDY_PROGRESS_BACKUP_FORMAT &&
    parsed.schemaVersion === STUDY_PROGRESS_BACKUP_SCHEMA_VERSION,
  "This backup format or version is not supported.");
  const exportedAt = parsed.exportedAt;
  if (!isCanonicalTimestamp(exportedAt)) throw new Error("The backup timestamp is missing or invalid.");

  const courses = normalizePracticeChecks(parsed.courses);
  assertValid(courses !== null, "The backup must contain exactly 12 valid course checkmarks.");
  return { exportedAt, courses };
}

export function createStudyProgressBackup(
  courses: PracticeChecks,
  exportedAt = new Date().toISOString(),
): StudyProgressBackup {
  const clean = normalizePracticeChecks(courses);
  assertValid(clean !== null, "Study checkmarks are invalid and cannot be exported.");
  const candidate: StudyProgressBackup = {
    format: STUDY_PROGRESS_BACKUP_FORMAT,
    schemaVersion: STUDY_PROGRESS_BACKUP_SCHEMA_VERSION,
    exportedAt,
    courses: clean,
  };
  // Reuse the import boundary so generated files always satisfy the parser.
  parseStudyProgressBackup(JSON.stringify(candidate));
  return candidate;
}

/**
 * Replace only the approved checkmark arrays in an existing study session.
 * Other per-course state (notes, references, route progress and review state)
 * is preserved, and imported arrays are copied to prevent aliasing.
 */
export function applyStudyProgressBackup<T extends { completed: boolean[] }>(
  current: Record<import("../student/study-hub").StudentTrack, T>,
  backup: Pick<ParsedStudyProgressBackup, "courses">,
): Record<import("../student/study-hub").StudentTrack, T> {
  return {
    ...current,
    hifz: Object.assign({}, current.hifz, { completed: backup.courses.hifz.slice() }),
    alim: Object.assign({}, current.alim, { completed: backup.courses.alim.slice() }),
    sanatayn: Object.assign({}, current.sanatayn, { completed: backup.courses.sanatayn.slice() }),
    foundations: Object.assign({}, current.foundations, { completed: backup.courses.foundations.slice() }),
  };
}
