import type { NavSection } from '../features/navigation/full-tabs';
import { SourceConfidenceGuide } from './SourceConfidenceGuide';
const STEPS = [
  { title: 'Ask Zakaria AI', text: 'Ask about Islam, get clear explanations and revision support, or prepare a community enquiry. Assessed work and unrelated general-purpose tasks remain out of scope.' },
  { title: 'Privacy checks first', text: 'Known private identifiers are screened in the browser and checked again at the server. These checks are imperfect: never share secrets, sensitive details or other people’s information.' },
  { title: 'Sources before certainty', text: 'The app can retrieve a cited reference from configured services, but an API response is not scholarly authentication or a complete tafsir.' },
  { title: 'Know when to stop', text: 'The AI should acknowledge uncertainty instead of inventing rulings, verses, narrations or local mosque information.' },
  { title: 'Check with qualified people', text: 'Personal rulings, conflicting views and sensitive religious questions should be taken to a qualified scholar. Local mosque arrangements require official confirmation.' },
] as const;
export function HowItWorks({ onNavigate }: { onNavigate: (page: NavSection) => void }) {
  return <section className="page-content" aria-labelledby="how-heading">
    <div className="feature-banner"><span className="feature-banner-icon" aria-hidden="true">?</span><div><h2 id="how-heading">How Zakaria AI is designed to respond</h2><p>Five safeguards and decisions behind an independent, community-first and Deen-centred companion.</p></div></div>
    <ol className="how-steps">{STEPS.map((step,index) => <li key={step.title}><span aria-hidden="true">{index + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol>
    <SourceConfidenceGuide onNavigate={onNavigate} />
    <div className="page-bottom-note"><h3>Important status</h3><p>This is a description of intended and locally tested behaviour, not a guarantee of flawless safety or a claim that the app is publicly deployed. The live build and independent reviews are outstanding.</p>
      <div className="page-actions"><button type="button" className="page-primary-btn" onClick={() => onNavigate('chat')}>Open AI Chat ↗</button><button type="button" className="page-outline-btn" onClick={() => onNavigate('help')}>Help & Privacy ↗</button></div>
    </div>
  </section>;
}
