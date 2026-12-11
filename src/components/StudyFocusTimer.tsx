import { useCallback, useEffect, useRef, useState } from "react";
import { clockLabel, durationMs, elapsedMs, FOCUS_MINUTES, remainingMs, type FocusMinutes } from "../features/student/focus-timer";

/** Optional focus timer, local to this mounted workspace. Nothing is saved,
 * synced, notified, scored or submitted to an AI provider. */
// A monotonic clock is not affected by manual clock changes or NTP corrections.
const focusNow = () => performance.now();

export function StudyFocusTimer({ active }: { active: boolean }) {
  const [minutes, setMinutes] = useState<FocusMinutes>(10);
  const [spent, setSpent] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  // State updates can be batched: visibility and route deactivation may both
  // request a pause before React commits. This ref makes the transition atomic.
  const runningStartedAtRef = useRef<number | null>(null);
  const [now, setNow] = useState(focusNow);
  const begin = useCallback(() => {
    const instant = focusNow();
    runningStartedAtRef.current = instant;
    setNow(instant);
    setStartedAt(instant);
  }, []);
  const pause = useCallback(() => {
    const instant = runningStartedAtRef.current;
    if (instant === null) return;
    // Consume the active start synchronously so duplicate pause events are no-ops.
    runningStartedAtRef.current = null;
    setSpent(old => Math.min(durationMs(minutes), old + elapsedMs(instant, focusNow())));
    setStartedAt(null);
  }, [minutes]);
  const reset = useCallback(() => {
    runningStartedAtRef.current = null;
    setStartedAt(null);
    setSpent(0);
    setNow(focusNow());
  }, []);
  useEffect(() => { if (!active && startedAt !== null) pause(); }, [active,startedAt,pause]);
  const runningElapsed = startedAt === null ? 0 : elapsedMs(startedAt,now);
  const left = remainingMs(durationMs(minutes),spent,runningElapsed);
  const finished = left === 0;
  const running = startedAt !== null && !finished;
  const progress = Math.max(0,Math.min(100,100*(1-left/durationMs(minutes))));

  useEffect(() => {
    if (startedAt === null || !active) return;
    const tick=() => setNow(focusNow());
    const interval=window.setInterval(tick,1000);
    // Pausing when the tab becomes hidden avoids misleading silent 'study
    // sessions' while the student does something else.
    const onVisibility=() => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange",onVisibility);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange",onVisibility); };
  },[startedAt,pause,active]);

  useEffect(() => {
    if (finished && startedAt !== null) {
      // Stop counting automatically; no sound, badge or notification.
      runningStartedAtRef.current = null;
      setSpent(durationMs(minutes));
      setStartedAt(null);
    }
  },[finished,startedAt,minutes]);

  return (
    <section className="zd-focus" aria-labelledby="zd-focus-title">
      <div className="zd-focus-head"><div>
        <p className="full-page-kicker">OPTIONAL · PRIVATE · NO STREAKS</p>
        <h3 id="zd-focus-title">Quiet study focus</h3>
        <p>Choose 5, 10, 15 or 25 minutes, pause whenever you need, or reset. We don't measure your faith or send activity anywhere.</p>
      </div>
      <strong className="zd-focus-clock" role="timer" aria-live="off">{clockLabel(left)}</strong></div>
      <div className="zd-focus-modes" role="group" aria-label="Focus session length">
        {FOCUS_MINUTES.map(value=><button type="button" key={value}
          disabled={running} aria-pressed={minutes===value}
          onClick={()=>{setMinutes(value);reset();}}>{value} minutes</button>)}
      </div>
      <div className="zd-focus-progress" role="progressbar" aria-label="Time in this focus session"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <span style={{width:progress+"%"}}/>
      </div>
      <div className="zd-focus-actions">
        {!running ? <button type="button" onClick={begin} disabled={finished || !active}>{spent > 0 ? "Resume" : "Start focus"}</button>
          : <button type="button" onClick={pause}>Pause</button>}
        <button type="button" onClick={reset} disabled={startedAt===null && spent===0 && !finished}>Reset</button>
      </div>
      <p className="zd-focus-status" role="status">{finished
        ? "Your focus period ended. You can take a break or reset to begin another session."
        : running ? "Focus running. Switching tabs pauses the timer."
          : spent > 0 ? "Paused. Resume whenever you're ready." : "Ready when you are. Study at your own pace."}</p>
    </section>
  );
}
