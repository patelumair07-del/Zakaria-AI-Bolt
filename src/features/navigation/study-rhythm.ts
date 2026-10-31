import type { NavSection } from './full-tabs';

/** Optional study prompts, deliberately not a worship tracker or religious score. */
export const WEEKLY_STUDY = [
  { id: 'context', title: 'Read one ayah in context', detail: 'Check a numbered Qur’an reference in its surrounding passage.', page: 'quran-references' },
  { id: 'meaning', title: 'Reflect on a sourced reminder', detail: 'Read the reference and consider one practical lesson.', page: 'daily-deen' },
  { id: 'dua', title: 'Understand a dua', detail: 'Read its meaning and source before memorising it.', page: 'duas' },
  { id: 'hadith', title: 'Study hadith provenance', detail: 'Learn what a reference, narrator and grading can and cannot establish.', page: 'hadith-guide' },
  { id: 'salah', title: 'Review a salah learning resource', detail: 'Use the study tools, not a public count of private worship.', page: 'deen-tools' },
  { id: 'scholar', title: 'Identify a question for a scholar', detail: 'Notice where an AI cannot give a personal religious ruling.', page: 'scholar' },
  { id: 'review', title: 'Review and verify notes', detail: 'Recheck a source before treating an AI answer as established.', page: 'notebook' },
] as const satisfies ReadonlyArray<{ id: string; title: string; detail: string; page: NavSection }>;

export type WeeklyStudyId = typeof WEEKLY_STUDY[number]['id'];
export const VALID_WEEKLY_IDS: ReadonlySet<string> = new Set(WEEKLY_STUDY.map(step => step.id));
export function toggleWeeklyStudy(completed: readonly WeeklyStudyId[], id: WeeklyStudyId): WeeklyStudyId[] {
  if (!VALID_WEEKLY_IDS.has(id)) return [...completed];
  return completed.includes(id) ? completed.filter(step => step !== id) : [...completed, id];
}
export function weeklyStudyCount(completed: readonly WeeklyStudyId[]): number {
  return WEEKLY_STUDY.filter(step => completed.includes(step.id)).length;
}

/** Checklist never authenticates a quotation or gives a fatwa. */
export const SOURCE_CHECKPOINTS = [
  { id: 'reference', label: 'I can identify the original reference rather than a screenshot.' },
  { id: 'context', label: 'I have read the source in its surrounding context.' },
  { id: 'translation', label: 'I have distinguished translation, paraphrase and commentary.' },
  { id: 'authentication', label: 'For a hadith, a qualified source has established its authenticity.' },
  { id: 'scholar', label: 'For a personal ruling or disputed interpretation, I will consult a qualified scholar.' },
] as const;
export type SourceCheckpointId = typeof SOURCE_CHECKPOINTS[number]['id'];
export function sourceChecklistGuidance(checked: readonly SourceCheckpointId[]): string {
  return SOURCE_CHECKPOINTS.every(item => checked.includes(item.id))
    ? 'Your personal review checklist is complete. This does NOT authenticate the claim or replace qualified scholarly review.'
    : 'This claim is not verified by this checklist. Check the source and seek qualified scholarly guidance before sharing.';
}
