/** Entirely in-memory reflection state, never saved or uploaded automatically. */
export type ReflectionDraft = Readonly<{ prompt: number; draft: string }>;
export const EMPTY_REFLECTION: ReflectionDraft = Object.freeze({ prompt: 0, draft: '' });

export const REFLECTION_PROMPTS = [
  'What lesson from today’s sourced passage would I like to understand better?',
  'Which part of the meaning should I check with a reliable commentary or teacher?',
  'What respectful question might I ask a qualified scholar?',
] as const;

export function updateReflectionDraft(previous: ReflectionDraft, nextText: string): ReflectionDraft {
  return { prompt: previous.prompt, draft: String(nextText).slice(0, 2000) };
}

export function updateReflectionPrompt(previous: ReflectionDraft, prompt: number): ReflectionDraft {
  return Number.isInteger(prompt) && prompt >= 0 && prompt < REFLECTION_PROMPTS.length
    ? { prompt, draft: previous.draft } : previous;
}

/** Explicit copy/export only. Export is a plain-text unverified personal note. */
export function formatReflectionText(reflection: ReflectionDraft): string {
  const prompt = REFLECTION_PROMPTS[reflection.prompt] ?? REFLECTION_PROMPTS[0];
  const draft = reflection.draft.slice(0, 2000).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return `Personal reflection — Zakaria AI\nNot a verified religious source or ruling.\n\nPrompt: ${prompt}\n\n${draft}\n`;
}

export function reflectionExportFilename(date: Date): string {
  const day = Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : 'undated';
  return `zakaria-private-reflection-${day}.txt`;
}
