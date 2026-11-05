/** Deterministic focus clock maths. No telemetry, storage, marks or badges. */
export const FOCUS_MINUTES = [5, 10, 15] as const;
export type FocusMinutes = typeof FOCUS_MINUTES[number];
export function durationMs(minutes: FocusMinutes): number { return minutes * 60_000; }
export function elapsedMs(startedAt: number, now: number): number {
  if (!Number.isFinite(startedAt) || !Number.isFinite(now)) return 0;
  return Math.max(0, now - startedAt);
}
export function remainingMs(duration: number, alreadyElapsed: number, runningElapsed = 0): number {
  return Math.max(0, Math.round(duration) - Math.max(0, alreadyElapsed) - Math.max(0, runningElapsed));
}
export function clockLabel(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60), rest = seconds % 60;
  return String(minutes).padStart(2,"0")+":"+String(rest).padStart(2,"0");
}
