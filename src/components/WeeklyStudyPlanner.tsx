import type { NavSection } from '../features/navigation/full-tabs';
import { WEEKLY_STUDY, weeklyStudyCount, type WeeklyStudyId } from '../features/navigation/study-rhythm';
export function WeeklyStudyPlanner({ checked, onToggle, onReset, onNavigate }: { checked: WeeklyStudyId[]; onToggle: (id: WeeklyStudyId) => void; onReset: () => void; onNavigate: (id: NavSection) => void }) {
  return <section className="v104-workspace" aria-labelledby="v104-week-heading">
    <p className="full-page-kicker">Plan, don't pressure</p><h3 id="v104-week-heading">Seven flexible study ideas</h3>
    <p>These are optional learning intentions, not daily obligations or a score of your Deen. Tick what helps, in any order; everything resets when you refresh.</p>
    <p className="v104-small" role="status" aria-live="polite">{weeklyStudyCount(checked)} of 7 optional study ideas marked for this session.</p>
    <div className="v104-study-list">{WEEKLY_STUDY.map(step => <div className="v104-study-row" key={step.id}>
      <label><input type="checkbox" checked={checked.includes(step.id)} onChange={() => onToggle(step.id)} /><span><strong>{step.title}</strong><small>{step.detail}</small></span></label>
      <button type="button" className="page-outline-btn" onClick={() => onNavigate(step.page)}>Open ↗</button>
    </div>)}</div>
    <button type="button" className="page-outline-btn" onClick={onReset}>Reset study ideas</button>
  </section>;
}
