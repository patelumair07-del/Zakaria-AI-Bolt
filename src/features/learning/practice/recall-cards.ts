/**
 * Builds a simple recall deck from learner-supplied notes.
 * It does not generate answers, religious claims, citations or official syllabus content.
 */
export interface RecallCard {
  id: string;
  prompt: string;
  sourceText: string;
  provenance: "user_supplied";
}
export type RecallStudyArea = "hifz" | "sabqi" | "manzil" | "alimiyyah" | "sanatayn" | "naazirah" | "arabic" | "dawah-tabligh" | "general";
export interface RecallDeck { title: string; cards: RecallCard[]; source: "user_supplied_notes"; studyArea: RecallStudyArea; }

export const RECALL_STUDY_AREA_LABELS: Record<RecallStudyArea, string> = {
  hifz: "Hifz",
  sabqi: "Sabqi",
  manzil: "Manzil",
  alimiyyah: "Alimiyyah",
  sanatayn: "Sanatayn",
  naazirah: "Naazirah",
  arabic: "Arabic",
  "dawah-tabligh": "Dawah & Tabligh",
  general: "General revision",
};

const VALID_STUDY_AREAS = new Set<RecallStudyArea>(Object.keys(RECALL_STUDY_AREA_LABELS) as RecallStudyArea[]);
const MAX_INPUT = 6000;
const MAX_CARDS = 20;

function makePrompt(index: number): string {
  return "Recall the key idea from note " + (index + 1) + ".";
}

export function buildRecallDeck(notes: string, title = "My revision deck", studyArea: RecallStudyArea = "general"): RecallDeck {
  if (typeof notes !== "string" || !notes.trim()) throw new Error("Add your own notes before creating a recall deck.");
  if (notes.length > MAX_INPUT) throw new Error("Notes must be 6,000 characters or fewer.");
  if (!VALID_STUDY_AREAS.has(studyArea)) throw new Error("Choose a recognised study area.");
  const lines = notes.split(/\r?\n|(?<=[.!?؟])\s+/u).map(line => line.trim()).filter(Boolean).slice(0, MAX_CARDS);
  if (!lines.length) throw new Error("No usable note sections were found.");
  return {
    title: title.trim().slice(0, 80) || "My revision deck",
    source: "user_supplied_notes",
    studyArea,
    cards: lines.map((sourceText, index) => ({
      id: "recall-" + (index + 1),
      prompt: makePrompt(index),
      sourceText,
      provenance: "user_supplied",
    })),
  };
}

export type RecallRating = "review" | "nearly" | "recalled";

export interface RecallRatingSummary {
  review: number;
  nearly: number;
  recalled: number;
}

/** Counts only the learner's optional self-ratings; this is not an assessment. */
export function summariseRecallRatings(ratings: Record<string, RecallRating>): RecallRatingSummary {
  return Object.values(ratings).reduce<RecallRatingSummary>((summary, rating) => {
    summary[rating] += 1;
    return summary;
  }, { review: 0, nearly: 0, recalled: 0 });
}
