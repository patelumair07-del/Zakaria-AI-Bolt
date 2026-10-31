import { isValidQuranVerse } from "../zakaria-ai/quran/reference-boundary.ts";

/** Offline structural check only. It cannot verify a quotation or a hadith. */
export type SourceReferenceCheck =
  | { kind: "quran-reference"; surah: number; ayah: number; message: string; externalUrl: string }
  | { kind: "invalid-quran-reference"; message: string }
  | { kind: "manual-review"; message: string };

export const SOURCE_REVIEW_STEPS = [
  "Find the primary publication or original text, not a forwarded image.",
  "Compare the full wording, context and attribution against the source.",
  "For Qur'an, check the actual ayah text and its surah/verse reference.",
  "For hadith or rulings, check scholarly authentication and context with a qualified scholar.",
] as const;

export function checkSourceReference(input: unknown): SourceReferenceCheck {
  if (typeof input !== "string" || input.length > 300) {
    return { kind: "manual-review", message: "Enter a brief source reference to review manually." };
  }
  const text = input.trim();
  // Deliberately only exact numeric syntax, never guess a surah from free text.
  const match = /^(?:qur['’]?an\s+)?(\d{1,3}):(\d{1,3})$/i.exec(text);
  if (!match) {
    if (/^(?:qur['’]?an\s+)?\d+\s*[:：]\s*\d+/.test(text)) {
      return { kind: "invalid-quran-reference", message: "Use an exact numerical reference, e.g. 2:255. Check the original source." };
    }
    return { kind: "manual-review", message: "No exact numeric Qur'an reference detected. Check the primary source manually." };
  }
  const surah = Number(match[1]);
  const ayah = Number(match[2]);
  if (!isValidQuranVerse(surah, ayah)) {
    return { kind: "invalid-quran-reference", message: "This surah/ayah number is outside the Qur'an's known verse boundaries." };
  }
  return {
    kind: "quran-reference", surah, ayah,
    message: "The surah and ayah numbers are structurally possible. This does NOT verify the quotation, translation, interpretation or its attribution.",
    externalUrl: `https://quran.com/${surah}/${ayah}`,
  };
}

/** Never call a completed checklist a verified or scholarly approved source. */
export function formatPrivateSourceReview(input: {
  reference: string; notes: string; completed: readonly boolean[];
}): string {
  const reference = typeof input.reference === "string" ? input.reference.slice(0, 300).trim() : "";
  const notes = typeof input.notes === "string" ? input.notes.slice(0, 1000).trim() : "";
  const steps = SOURCE_REVIEW_STEPS.map((step, i) => `${input.completed[i] === true ? "[x]" : "[ ]"} ${step}`);
  return [
    "Zakaria AI — Personal Source Review (UNVERIFIED)",
    `Reference: ${reference || "Not recorded"}`,
    ...steps,
    `Notes: ${notes || "None"}`,
    "This is a personal checklist, NOT an authenticity certificate, fatwa or mosque approval.",
  ].join("\n");
}
