import { describe, expect, it } from 'vitest';
import { JOURNEY_STEPS, completedJourneyCount, toggleJourneyStep } from './journey-plan';

describe('private learning journey', () => {
  it('starts with six optional steps and no completion claim', () => {
    expect(JOURNEY_STEPS).toHaveLength(6);
    expect(completedJourneyCount([])).toBe(0);
  });

  it('adds and removes a selected step without mutating the previous list', () => {
    const initial: Array<(typeof JOURNEY_STEPS)[number]['id']> = [];
    const selected = toggleJourneyStep(initial, 'read');
    expect(selected).toEqual(['read']);
    expect(initial).toEqual([]);
    expect(toggleJourneyStep(selected, 'read')).toEqual([]);
  });

  it('counts only known unique steps', () => {
    expect(completedJourneyCount(['read', 'read', 'notes'])).toBe(2);
  });

  it('preserves existing state for an unknown step id', () => {
    const initial = ['read'] as Array<(typeof JOURNEY_STEPS)[number]['id']>;
    expect(toggleJourneyStep(initial, 'unknown' as never)).toEqual(initial);
  });
});
