import { JOURNEY_STEPS, completedJourneyCount, type JourneyStepId } from '../features/navigation/journey-plan';
import type { NavSection } from '../features/navigation/full-tabs';
import { WeeklyStudyPlanner } from './WeeklyStudyPlanner';
import type { WeeklyStudyId } from '../features/navigation/study-rhythm';

/** Checklist remains in the parent App state while switching pages; never uploaded. */
export function JourneyDashboard({ completed, onToggle, onReset, onNavigate, savedNotes, chatCount, weeklyChecked, onWeeklyToggle, onWeeklyReset }:
 { completed: JourneyStepId[]; onToggle: (id: JourneyStepId) => void; onReset: () => void; onNavigate: (page: NavSection) => void; savedNotes: number; chatCount: number; weeklyChecked: WeeklyStudyId[]; onWeeklyToggle: (id: WeeklyStudyId) => void; onWeeklyReset: () => void }) {
  const done = completedJourneyCount(completed);
  return <section className="journey-dashboard page-content" aria-labelledby="journey-heading">
    <div className="feature-banner"><span className="feature-banner-icon" aria-hidden="true">✧</span><div><h2 id="journey-heading">Your learning, your pace</h2><p>Choose small steps for your Islamic learning. This is not a measure of faith or worship, and there are no streaks or rankings.</p></div></div>
    <div className="journey-stats" aria-label="Session learning overview">
      <div><strong>{done} / {JOURNEY_STEPS.length}</strong><span>Optional learning steps checked</span></div>
      <div><strong>{savedNotes}</strong><span>Study notes saved on this browser</span></div>
      <div><strong>{chatCount}</strong><span>Questions asked in this conversation</span></div>
    </div>
    <h3>My six study steps</h3>
    <p className="page-muted">Tick a step yourself only after you do it. The tick is a personal reminder, not religious or scholarly verification.</p>
    <div className="journey-steps">
      {JOURNEY_STEPS.map(step => <div className="journey-step" key={step.id}>
        <label><input type="checkbox" checked={completed.includes(step.id)} onChange={() => onToggle(step.id)} /> <span><strong>{step.title}</strong><small>{step.detail}</small></span></label>
        <button type="button" className="page-outline-btn" onClick={() => onNavigate(step.page)}>Open page <span aria-hidden="true">↗</span></button>
      </div>)}
    </div>
    <WeeklyStudyPlanner checked={weeklyChecked} onToggle={onWeeklyToggle} onReset={onWeeklyReset} onNavigate={onNavigate} />
    <div className="page-bottom-note"><button type="button" onClick={onReset} className="page-outline-btn">Reset my steps</button><p>Session-only checklist. Switching tabs keeps it; refreshing or closing this page resets it. No data is sent or saved for this checklist.</p></div>
  </section>;
}
