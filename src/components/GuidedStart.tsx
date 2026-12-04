import { useState } from "react";
import type { NavSection } from "../features/navigation/full-tabs";
import {
  VISITOR_GOALS, VISITOR_ROLES, guidedStartRecommendations,
  type VisitorGoal, type VisitorRole,
} from "../features/onboarding/guided-start";

/** The choices are temporary session UI state; no persistence, account access
 * or automated profiling. Navigating to a page uses the normal app router. */
export function GuidedStart({ onNavigate }: { onNavigate: (page: NavSection) => void }) {
  const [role, setRole] = useState<VisitorRole>("new");
  const [goal, setGoal] = useState<VisitorGoal>("learn");
  const [expanded, setExpanded] = useState(false);
  const result = guidedStartRecommendations(role, goal);

  return (
    <section className="zd-guide" aria-labelledby="zd-guide-title">
      <div className="zd-guide-heading">
        <p className="zd-guide-eyebrow">YOUR STARTING POINT</p>
        <h2 id="zd-guide-title">Find your way in Zakaria AI</h2>
        <p>Choose what brings you here and what you'd like to do. We'll suggest three relevant places to explore. No login or personal details needed.</p>
        <button type="button" className="zd-guide-toggle" aria-expanded={expanded}
          aria-controls="zd-guide-controls" onClick={() => setExpanded(value => !value)}>
          {expanded ? "Hide my suggestions" : "Find my first steps"} <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div id="zd-guide-controls" hidden={!expanded}>
          <div className="zd-guide-filters">
            <label htmlFor="zd-guide-role">I am...</label>
            <select id="zd-guide-role" value={role} onChange={event => setRole(event.target.value as VisitorRole)}>
              {VISITOR_ROLES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <label htmlFor="zd-guide-goal">I want to...</label>
            <select id="zd-guide-goal" value={goal} onChange={event => setGoal(event.target.value as VisitorGoal)}>
              {VISITOR_GOALS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </div>
          <h3 className="zd-guide-results-title" aria-live="polite" aria-atomic="true">{result.title}</h3>
          <div className="zd-guide-results" role="list">
            {result.recommendations.map((item, index) => (
              <div className="zd-guide-card" role="listitem" key={item.page}>
                <span className="zd-guide-card-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h4>{item.label}</h4>
                <p>{item.description}</p>
                <button type="button" onClick={() => onNavigate(item.page)}>
                  Open {item.label} <span aria-hidden="true">↗</span>
                </button>
              </div>
            ))}
          </div>
          <p className="zd-guide-note">{result.note}</p>
          <button type="button" className="zd-guide-reset" onClick={() => {
            setRole("new"); setGoal("learn");
          }}>Reset my choices</button>
      </div>
    </section>
  );
}
