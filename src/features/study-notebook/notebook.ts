import type { ChatMessage, ChatSourceMeta } from "../chat/types";
import { parseChatSourceMeta } from "../chat/source-validation.ts";

/** Stored only after an explicit click, in the current browser profile. Not encrypted or synced. */
export const STUDY_NOTEBOOK_KEY = "zakaria-ai.study-notebook.v1";
/** Keep guest and signed-in notebooks in different browser storage slots. */
export function studyNotebookKeyForAccount(userId: string | null): string {
  if (userId === null) return STUDY_NOTEBOOK_KEY;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    throw new Error("Invalid account identity for private study-notebook storage.");
  }
  return `${STUDY_NOTEBOOK_KEY}.account.${userId.toLowerCase()}`;
}

export const MAX_STUDY_BOOKMARKS = 30;
export const MAX_STUDY_ANSWER_LENGTH = 2500;
export const MAX_STUDY_TITLE_LENGTH = 120;
export const MAX_STORAGE_CHARACTERS = 120_000;
export const MAX_NOTEBOOK_BACKUP_BYTES = 180_000;
export const NOTEBOOK_BACKUP_FORMAT = "zakaria-ai.study-notebook.backup";

export interface StudyBookmark {
  id: string;
  title: string;
  answer: string;
  sourceReference?: string;
  /** Canonical, source-bound retrieval metadata. This does NOT verify scholarly authenticity. */
  source?: ChatSourceMeta;
  addedAt: number;
  checkedByUser: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isValidBookmark(value: unknown): value is StudyBookmark {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && value.id.length > 0 && value.id.length <= 100 &&
    typeof value.title === "string" && value.title.length > 0 && value.title.length <= MAX_STUDY_TITLE_LENGTH &&
    typeof value.answer === "string" && value.answer.trim().length > 0 && value.answer.length <= MAX_STUDY_ANSWER_LENGTH &&
    typeof value.addedAt === "number" && Number.isFinite(value.addedAt) && value.addedAt > 0 && value.addedAt <= 8_640_000_000_000_000 &&
    typeof value.checkedByUser === "boolean" &&
    (value.sourceReference === undefined || (typeof value.sourceReference === "string" && value.sourceReference.length <= 250)) &&
    (value.source === undefined || (
      parseChatSourceMeta(value.source) !== undefined &&
      typeof value.sourceReference === "string" &&
      value.sourceReference === (value.source as ChatSourceMeta).reference
    ));
}

/** Unknown/corrupt/oversized data is never converted into displayable bookmarks. */
export function parseStudyBookmarks(raw: string | null): StudyBookmark[] {
  if (!raw || raw.length > MAX_STORAGE_CHARACTERS) return [];
  try {
    const decoded: unknown = JSON.parse(raw);
    if (!isRecord(decoded) || decoded.version !== 1 || !Array.isArray(decoded.items) || decoded.items.length > MAX_STUDY_BOOKMARKS) return [];
    if (!decoded.items.every(isValidBookmark)) return [];
    const ids = new Set(decoded.items.map((item: StudyBookmark) => item.id));
    if (ids.size !== decoded.items.length) return [];
    return decoded.items as StudyBookmark[];
  } catch {
    return [];
  }
}

export function makeStudyBookmark(message: ChatMessage, now: number): StudyBookmark | null {
  if (message.role !== "assistant" || !["demo", "live"].includes(message.status) || !message.content.trim() ||
    !Number.isFinite(now) || now <= 0 || now > 8_640_000_000_000_000) return null;
  if (typeof message.id !== "string" || !message.id || message.id.length > 100) return null;
  const answer = message.content.trim().slice(0, MAX_STUDY_ANSWER_LENGTH);
  const firstLine = answer.split(/\r?\n/, 1)[0].replace(/^[#*\s-]+/, "").trim();
  const title = (firstLine || "Saved AI answer").slice(0, MAX_STUDY_TITLE_LENGTH);
  const source = parseChatSourceMeta(message.source);
  // Keep the originally stated label even when its link cannot pass validation,
  // but never save or render an unsafe source URL as a clickable source.
  const statedReference = typeof message.source?.reference === "string" ? message.source.reference.trim().slice(0, 250) : undefined;
  const sourceReference = source?.reference ?? statedReference;
  return { id: message.id, title, answer, ...(sourceReference ? { sourceReference } : {}),
    ...(source ? { source } : {}), addedAt: now, checkedByUser: false };
}

export function addStudyBookmark(items: StudyBookmark[], next: StudyBookmark): StudyBookmark[] | null {
  if (!isValidBookmark(next) || items.length >= MAX_STUDY_BOOKMARKS || items.some((item) => item.id === next.id)) return null;
  return [next, ...items];
}

export function updateStudyCheck(items: StudyBookmark[], id: string, checked: boolean): StudyBookmark[] {
  return items.map((item) => item.id === id ? { ...item, checkedByUser: checked } : item);
}

/** Filter for records with a validated, clickable retrieval link. */
export function sourcedStudyBookmarks(items: StudyBookmark[]): StudyBookmark[] {
  return items.filter((item) => item.source !== undefined && parseChatSourceMeta(item.source) !== undefined);
}

export function searchStudyBookmarks(items: StudyBookmark[], search: string): StudyBookmark[] {
  const query = search.trim().toLocaleLowerCase();
  if (!query) return items;
  return items.filter((item) => [item.title, item.answer, item.sourceReference ?? ""].some((part) => part.toLocaleLowerCase().includes(query)));
}

export function serializeStudyBookmarks(items: StudyBookmark[]): string {
  if (items.length > MAX_STUDY_BOOKMARKS || !items.every(isValidBookmark) || new Set(items.map((x) => x.id)).size !== items.length) {
    throw new Error("Invalid study notebook data");
  }
  const result = JSON.stringify({ version: 1, items });
  if (result.length > MAX_STORAGE_CHARACTERS) throw new Error("Study notebook exceeds local size limit");
  return result;
}

export function exportStudyNotebook(items: StudyBookmark[]): string {
  const header = "Zakaria AI — personal study notes\nAI answers below are NOT automatically verified Islamic guidance, scholarly rulings, or approved mosque information. Check each citation independently. Review and remove personal data before sharing.\n";
  return header + items.map((item, i) => [
    `\n${i + 1}. ${item.title}`,
    `Saved: ${new Date(item.addedAt).toISOString().slice(0, 10)}`,
    `Personal check: ${item.checkedByUser ? "Marked as checked by the user (not scholarly authentication)" : "Not checked"}`,
    `Source stated in AI response: ${item.sourceReference || "None"}`,
    `Canonical retrieval link (metadata checked, not religiously authenticated): ${item.source && parseChatSourceMeta(item.source) ? item.source.sourceUrl : "No validated source link"}`,
    `Answer excerpt: ${item.answer}`,
  ].join("\n")).join("\n");
}

/** Manual, locally downloaded backup. No account upload or server transfer. */
export function exportStudyBackup(items: StudyBookmark[], exportedAt: number): string {
  // Reuse the same strict validation contract as browser persistence.
  serializeStudyBookmarks(items);
  if (!Number.isSafeInteger(exportedAt) || exportedAt < 1 || exportedAt > 8_640_000_000_000_000) {
    throw new Error("Invalid backup timestamp");
  }
  return JSON.stringify({ format: NOTEBOOK_BACKUP_FORMAT, version: 1, exportedAt, items }, null, 2);
}

/** Never silently repair a malformed or malicious backup. Fail closed. */
export function parseStudyBackup(raw: string): StudyBookmark[] {
  if (typeof raw !== "string" || !raw || raw.length > MAX_NOTEBOOK_BACKUP_BYTES) {
    throw new Error("The backup is empty or too large.");
  }
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw new Error("The backup is not valid JSON."); }
  if (!isRecord(parsed) || parsed.format !== NOTEBOOK_BACKUP_FORMAT || parsed.version !== 1 ||
      !Number.isSafeInteger(parsed.exportedAt) || Number(parsed.exportedAt) < 1 ||
      Number(parsed.exportedAt) > 8_640_000_000_000_000 || !Array.isArray(parsed.items)) {
    throw new Error("This is not a supported Zakaria AI study-notebook backup.");
  }
  if (parsed.items.length > MAX_STUDY_BOOKMARKS || !parsed.items.every(isValidBookmark) ||
      new Set(parsed.items.map((item: StudyBookmark) => item.id)).size !== parsed.items.length) {
    throw new Error("The backup contains invalid or duplicate study notes.");
  }
  // Re-check the storage size, exact source provenance and all other rules.
  const roundtrip = serializeStudyBookmarks(parsed.items as StudyBookmark[]);
  const restored = parseStudyBookmarks(roundtrip);
  if (restored.length !== parsed.items.length) throw new Error("Backup validation failed.");
  return restored;
}

export interface StudyBackupMerge {
  items: StudyBookmark[];
  added: number;
  skippedDuplicates: number;
  skippedCapacity: number;
}

/** Existing local notes win conflicts; imports never overwrite or delete notes. */
export function mergeStudyBackup(current: StudyBookmark[], incoming: StudyBookmark[]): StudyBackupMerge {
  // Revalidate values even if callers don't use parseStudyBackup.
  serializeStudyBookmarks(current);
  serializeStudyBookmarks(incoming);
  const ids = new Set(current.map((item) => item.id));
  const items = [...current];
  let added = 0, skippedDuplicates = 0, skippedCapacity = 0;
  for (const item of incoming) {
    if (ids.has(item.id)) { skippedDuplicates += 1; continue; }
    if (items.length >= MAX_STUDY_BOOKMARKS) { skippedCapacity += 1; continue; }
    items.push(item);
    ids.add(item.id);
    added += 1;
  }
  // A backup cannot bypass browser storage size constraints.
  serializeStudyBookmarks(items);
  return { items, added, skippedDuplicates, skippedCapacity };
}
