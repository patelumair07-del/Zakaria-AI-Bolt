import { useState } from "react";

/** Session-only goals: no religious ruling, streak pressure, or persistence. */
const SUGGESTIONS = [
  "Read and reflect on a Qur'an passage with a reliable translation",
  "Prepare a question for a qualified scholar",
  "Review a verified dua and its meaning",
];

export function DeenLearningGoals() {
  const [goals, setGoals] = useState<string[]>([...SUGGESTIONS]);
  const [done, setDone] = useState<boolean[]>([false, false, false]);
  const [notice, setNotice] = useState("");
  return <section aria-labelledby="learning-goals-title" className="content-section" style={{ padding: "1rem", marginBlock: "1rem", border: "1px solid #bbc7c1", borderRadius: "12px" }}>
    <h2 id="learning-goals-title">My private Deen learning goals</h2>
    <p>Plan three manageable learning activities. No streaks, scores, account sync, or judgement. Nothing here verifies a religious claim or replaces a scholar.</p>
    <fieldset><legend>My learning plan</legend>
      {goals.map((goal, i) => <div key={i} style={{ marginBlock: ".8rem" }}>
        <label htmlFor={`learning-goal-${i}`}>Goal {i + 1}</label>
        <input id={`learning-goal-${i}`} type="text" maxLength={160} autoComplete="off" value={goal} onChange={e => { const next = [...goals]; next[i] = e.target.value; setGoals(next); setDone(prev => prev.map((v, j) => i === j ? false : v)); setNotice(""); }} style={{ display: "block", width: "100%", maxWidth: "42rem" }} />
        <label><input type="checkbox" checked={done[i]} disabled={!goal.trim()} onChange={e => setDone(prev => prev.map((v, j) => i === j ? e.target.checked : v))} /> I completed this activity</label>
      </div>)}
    </fieldset>
    <p role="status">{done.filter(Boolean).length} of 3 activities marked complete. Take your time.</p>
    <button type="button" onClick={() => { setGoals([...SUGGESTIONS]); setDone([false, false, false]); setNotice("Learning plan reset."); }}>Reset plan</button>
    <button type="button" onClick={() => { setGoals(["", "", ""]); setDone([false, false, false]); setNotice("All goals cleared."); }} style={{ marginInlineStart: ".5rem" }}>Clear all</button>
    <p aria-live="polite">{notice}</p>
    <p><small>This plan is held only in this open page. Refreshing or closing clears it; it is not uploaded or saved.</small></p>
  </section>;
}
