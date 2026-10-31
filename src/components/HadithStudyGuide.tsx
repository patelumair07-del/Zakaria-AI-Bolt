import { useState } from 'react';
import type { NavSection } from '../features/navigation/full-tabs';
const CHECKS = [
  { title: 'Identify the exact source', description: 'Record the collection and hadith number or another precise locator.' },
  { title: 'Read the full narration', description: 'Check the complete wording and surrounding material rather than a cropped social post.' },
  { title: 'Check the grading', description: 'Find scholarly authentication and whether that grading is accepted or disputed.' },
  { title: 'Compare reliable explanations', description: 'Check context, variant narrations and how qualified scholars understand it.' },
  { title: 'Ask a scholar when needed', description: 'Do not derive personal legal rulings from isolated translations.' },
] as const;
export function HadithStudyGuide({ onNavigate }: { onNavigate: (page: NavSection) => void }) {
  const [checked, setChecked] = useState<boolean[]>(() => CHECKS.map(() => false));
  const count = checked.filter(Boolean).length;
  return <section className="page-content" aria-labelledby="hadith-heading">
    <div className="feature-banner"><span className="feature-banner-icon" aria-hidden="true">◎</span><div><h2 id="hadith-heading">Learn how to study a hadith</h2><p>Use a transparent source-checking process instead of relying on anonymous screenshots or AI-generated citations.</p></div></div>
    <div className="page-split"><article><h3>Reference before interpretation</h3><p>A hadith number, source and translation are starting points. They are not independently proof of authenticity, application or scholarly consensus.</p></article><article><h3>No invented narrations</h3><p>This guide deliberately includes no hadith quotes. Always open the original source and check the details before sharing.</p></article></div>
    <fieldset className="hadith-checklist"><legend>Your personal source-check checklist ({count}/{CHECKS.length})</legend>
      {CHECKS.map((item, i) => <label key={item.title}><input type="checkbox" checked={checked[i]} onChange={e => setChecked(prev => prev.map((v, j) => i === j ? e.target.checked : v))} /><span><strong>{item.title}</strong><small>{item.description}</small></span></label>)}
    </fieldset>
    <p role="status" className="page-muted">{count === CHECKS.length ? 'All steps marked. This still does not authenticate a narration.' : 'Checklist in progress. No automatic authenticity claim is made.'}</p>
    <div className="page-actions"><button className="page-outline-btn" type="button" onClick={() => setChecked(CHECKS.map(() => false))}>Clear checklist</button><button className="page-primary-btn" type="button" onClick={() => onNavigate('source-review')}>Open Source Checker ↗</button><button className="page-outline-btn" type="button" onClick={() => onNavigate('scholar')}>Prepare a scholar question ↗</button></div>
    <p className="page-muted">Your checkmarks are held in this mounted page only, not submitted or saved. Changing tabs clears them; use the Source Checker to prepare a separate local review.</p>
  </section>;
}
