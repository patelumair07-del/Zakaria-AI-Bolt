/**
 * RC101 source-intake boundary.
 * Every submission remains pending; this module cannot approve or publish material.
 */
export type SourceKind = "official_zakaria" | "quran" | "hadith" | "scholarly" | "educational" | "tabligh";
export interface SourceSubmission {
  title: string;
  url: string;
  kind: SourceKind;
  language: string;
  submittedAt: string;
  submittedBy: "user";
  status: "pending_review";
  approvalRequired: true;
}
const kinds: readonly SourceKind[] = ["official_zakaria", "quran", "hadith", "scholarly", "educational", "tabligh"];

export function createSourceSubmission(input: { title: string; url: string; kind: unknown; language: string; submittedAt: string }): SourceSubmission {
  const title = input.title.trim();
  const language = input.language.trim();
  if (!title || title.length > 160) throw new Error("Enter a source title of 1–160 characters.");
  if (typeof input.kind !== "string" || !kinds.includes(input.kind as SourceKind)) throw new Error("Choose a supported source category.");
  if (typeof input.url !== "string" || input.url.length > 2048) throw new Error("Use a valid HTTPS source URL.");
  let parsedUrl: URL;
  try { parsedUrl = new URL(input.url); } catch { throw new Error("Use a valid HTTPS source URL."); }
  if (parsedUrl.protocol !== "https:" || !parsedUrl.hostname || parsedUrl.username || parsedUrl.password) throw new Error("Use a valid HTTPS source URL without embedded credentials.");
  if (!language || language.length > 40) throw new Error("Enter a language label of 1–40 characters.");
  if (!Number.isFinite(Date.parse(input.submittedAt))) throw new Error("A valid submission timestamp is required.");
  return { title, url: parsedUrl.toString(), kind: input.kind as SourceKind, language, submittedAt: input.submittedAt, submittedBy: "user", status: "pending_review", approvalRequired: true };
}
