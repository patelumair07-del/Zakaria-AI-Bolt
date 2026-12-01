import { describe, expect, it } from 'vitest';
import {
  EMPTY_REFLECTION,
  REFLECTION_PROMPTS,
  formatReflectionText,
  reflectionExportFilename,
  updateReflectionDraft,
  updateReflectionPrompt,
} from './reflection-draft';

describe('private reflection draft', () => {
  it('keeps edits in a new in-memory value and caps the draft at 2,000 characters', () => {
    const next = updateReflectionDraft(EMPTY_REFLECTION, 'x'.repeat(2_100));
    expect(next).not.toBe(EMPTY_REFLECTION);
    expect(next.draft).toHaveLength(2_000);
    expect(EMPTY_REFLECTION.draft).toBe('');
  });

  it('changes only to a valid prompt while preserving the draft', () => {
    const current = { prompt: 0, draft: 'My note' };
    expect(updateReflectionPrompt(current, 2)).toEqual({ prompt: 2, draft: 'My note' });
    expect(updateReflectionPrompt(current, 3)).toBe(current);
    expect(updateReflectionPrompt(current, -1)).toBe(current);
    expect(updateReflectionPrompt(current, 1.5)).toBe(current);
  });

  it('exports a clear personal-note disclaimer and removes control characters', () => {
    const text = formatReflectionText({ prompt: 0, draft: 'A\u0000 note\u0007' });
    expect(text).toContain('Not a verified religious source or ruling.');
    expect(text).toContain(REFLECTION_PROMPTS[0]);
    expect(text).toContain('A note');
    expect(text).not.toContain('\u0000');
    expect(text).not.toContain('\u0007');
  });

  it('uses a stable date-based plain-text filename', () => {
    expect(reflectionExportFilename(new Date('2026-12-01T12:00:00Z'))).toBe('zakaria-private-reflection-2026-12-01.txt');
    expect(reflectionExportFilename(new Date(Number.NaN))).toBe('zakaria-private-reflection-undated.txt');
  });
});
