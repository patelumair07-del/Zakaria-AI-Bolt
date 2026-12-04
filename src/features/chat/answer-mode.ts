/** User-selected response shape for Islamic learning. This is a presentation preference, not a religious authority setting. */
export const DEEN_ANSWER_MODES = [
  {
    id: "clear",
    label: "Clear answer",
    shortLabel: "Quick",
    description: "A direct answer, key context and practical takeaway.",
  },
  {
    id: "study",
    label: "Study together",
    shortLabel: "Learn",
    description: "Break the idea down, explain key terms and finish with a recap and optional self-check.",
  },
  {
    id: "scholar-prep",
    label: "Prepare for a scholar",
    shortLabel: "Ask a scholar",
    description: "Organise the question and what to ask a qualified scholar; no pretend fatwa.",
  },
] as const;

export type DeenAnswerMode = typeof DEEN_ANSWER_MODES[number]["id"];

export function isDeenAnswerMode(value: unknown): value is DeenAnswerMode {
  return DEEN_ANSWER_MODES.some((mode) => mode.id === value);
}
