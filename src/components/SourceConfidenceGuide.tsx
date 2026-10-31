import { useState } from 'react';
import { SOURCE_CHECKPOINTS, sourceChecklistGuidance, type SourceCheckpointId } from '../features/navigation/study-rhythm';
import type { NavSection } from '../features/navigation/full-tabs';
export function SourceConfidenceGuide({ onNavigate }: { onNavigate: (id: NavSection) => void }) {
  const [checked, setChecked] = useState<SourceCheckpointId[]>([]);
  return <section className="v104-workspace" aria-labelledby="v104-source-heading">
    <p className="full-page-kicker">Before sharing a claim</p><h3 id="v104-source-heading">Source confidence checklist</h3>
    <p>Tick these only for your own study. This tool cannot inspect or certify an actual verse, hadith, translation or ruling.</p>
    <fieldset className="v104-checks"><legend>My review steps</legend>{SOURCE_CHECKPOINTS.map(item => <label key={item.id}>
      <input type="checkbox" checked={checked.includes(item.id)} onChange={() => setChecked(old => old.includes(item.id) ? old.filter(x => x !== item.id) : [...old, item.id])}/>
      <span>{item.label}</span></label>)}</fieldset>
    <p className="v104-guidance" role="status" aria-live="polite">{sourceChecklistGuidance(checked)}</p>
    <div className="page-actions"><button className="page-primary-btn" type="button" onClick={() => onNavigate('source-review')}>Open source checker ↗</button><button className="page-outline-btn" type="button" onClick={() => onNavigate('scholar')}>Prepare scholar question ↗</button><button className="page-outline-btn" type="button" onClick={() => setChecked([])}>Reset</button></div>
  </section>;
}
