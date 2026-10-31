/** Strict schema for private, opt-in activity progress backup. No network or storage. */
import { LEARNING_ACTIVITIES } from "./deen-activity-hub.ts";

export type ActivitySnapshot = { version: 1; completed: string[]; notes: Record<string, string> };
const ids = new Set(LEARNING_ACTIVITIES.map(item => item.id));
const allowedTopLevel = ["completed", "notes", "version"];
const MAX_BACKUP_SIZE = 35_000;
function record(input: unknown): input is Record<string, unknown> {
  return input !== null && typeof input === "object" && !Array.isArray(input);
}
export function validateActivitySnapshot(input: unknown): ActivitySnapshot {
  if (!record(input) || Object.keys(input).sort().join("|") !== allowedTopLevel.join("|") || input.version !== 1 ||
      !Array.isArray(input.completed) || input.completed.length > 50 || !record(input.notes) || Object.keys(input.notes).length > 50) {
    throw new Error("Invalid activity backup format.");
  }
  const completed = input.completed;
  if (completed.some(id => typeof id !== "string" || !ids.has(id)) || new Set(completed).size !== completed.length) {
    throw new Error("Invalid activity completion list.");
  }
  const notes: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [id, note] of Object.entries(input.notes)) {
    if (!ids.has(id) || typeof note !== "string" || note.length > 500) {
      throw new Error("Invalid activity note.");
    }
    if (note.length) notes[id] = note;
  }
  return { version: 1, completed: LEARNING_ACTIVITIES.filter(item => completed.includes(item.id)).map(item => item.id), notes };
}
export function serialiseActivitySnapshot(done: readonly string[], notes: Record<string, string>): string {
  const raw = JSON.stringify({ version: 1, completed: [...done], notes });
  if (raw.length > MAX_BACKUP_SIZE) throw new Error("Activity backup is too large.");
  return JSON.stringify(validateActivitySnapshot(JSON.parse(raw)));
}
export function parseActivitySnapshot(raw: string): ActivitySnapshot {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_BACKUP_SIZE) throw new Error("Invalid activity backup size.");
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw new Error("Activity backup is not valid JSON."); }
  return validateActivitySnapshot(parsed);
}

/** Pure, opt-in follow-up prompt builder. NEVER pretends to supply a scholarly ruling. */
export function formatActivityScholarQuestion(activityId: string, personalNote: string): string {
  const activity = LEARNING_ACTIVITIES.find(item => item.id === activityId);
  if (!activity || typeof personalNote !== "string" || personalNote.length > 500) {
    throw new Error("Invalid learning activity or note.");
  }
  const cleaned = personalNote.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ").trim();
  return [
    "Personal question for a qualified scholar — UNVERIFIED DRAFT",
    `Topic: ${activity.title}`,
    `Study focus: ${activity.category}`,
    `My question or context: ${cleaned || "I would appreciate guidance on this topic."}`,
    "Please check original sources and context; this draft does not provide a ruling or a verified attribution.",
    "Do not include other people's private details before sharing this question.",
  ].join("\n");
}
