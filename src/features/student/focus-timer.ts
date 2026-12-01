/** Deterministic focus clock maths. No telemetry, storage, marks or badges. */
export const FOCUS_MINUTES = [5, 10, 15, 25] as const;
export type FocusMinutes = typeof FOCUS_MINUTES[number];
export function durationMs(minutes: FocusMinutes): number { return minutes * 60_000; }
export function elapsedMs(startedAt: number, now: number): number {
  if (!Number.isFinite(startedAt) || !Number.isFinite(now)) return 0;
  return Math.max(0, now - startedAt);
}
export function remainingMs(duration: number, alreadyElapsed: number, runningElapsed = 0): number {
  // Malformed state must fail closed to a bounded countdown rather than NaN.
  const safe = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0;
  return Math.max(0, Math.round(safe(duration)) - safe(alreadyElapsed) - safe(runningElapsed));
}
export function clockLabel(ms: number): string {
  const seconds = Math.max(0, Math.ceil((Number.isFinite(ms) ? ms : 0) / 1000));
  const minutes = Math.floor(seconds / 60), rest = seconds % 60;
  return String(minutes).padStart(2,"0")+":"+String(rest).padStart(2,"0");
}
