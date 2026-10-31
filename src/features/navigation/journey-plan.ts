/** Personal learning intentions, not religious merit or a measure of faith. */
export const JOURNEY_STEPS = [
  { id: "read", title: "Read a Qur’an passage", detail: "Choose a numbered ayah and read it in context.", page: "quran-references" },
  { id: "reflect", title: "Reflect on a verified reminder", detail: "Read today’s educational reflection with its source link.", page: "daily-deen" },
  { id: "dua", title: "Study a dua", detail: "Read the source and meaning rather than memorising an unsourced quote.", page: "duas" },
  { id: "verify", title: "Practise source checking", detail: "Check the source, reference and context of a claim.", page: "source-review" },
  { id: "question", title: "Prepare a scholar question", detail: "Write down a complex question without sharing identifying details.", page: "scholar" },
  { id: "notes", title: "Review a study note", detail: "Revisit an answer you saved and check it independently.", page: "notebook" },
] as const;
export type JourneyStepId = typeof JOURNEY_STEPS[number]['id'];
export function completedJourneyCount(completed: readonly JourneyStepId[]) {
  return JOURNEY_STEPS.filter(item => completed.includes(item.id)).length;
}
export function toggleJourneyStep(completed: readonly JourneyStepId[], id: JourneyStepId): JourneyStepId[] {
  if (!JOURNEY_STEPS.some(step => step.id === id)) return [...completed];
  return completed.includes(id) ? completed.filter(step => step !== id) : [...completed, id];
}
