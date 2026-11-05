import type { NavSection } from '../features/navigation/full-tabs';
import { ShareDemo } from './ShareDemo';
import { GuidedStart } from './GuidedStart';
const PATHS: { title: string; text: string; pages: { page: NavSection; label: string }[] }[] = [
  { title: 'I’m studying Hifz, Alimiyyah or Sanatayn', text: 'Organise revision, make a small study plan and prepare a safe AI study question without uploading private notes.', pages: [{ page: 'learning-goals', label: 'Student Study Hub' }, { page: 'quran-references', label: 'Qur’an references' }, { page: 'chat', label: 'Ask Zakaria AI' }] },
  { title: 'I’m new to learning', text: 'Start with an accessible reflection, build your own learning plan and save useful notes.', pages: [{ page: 'daily-deen', label: 'Daily reflection' }, { page: 'explore', label: 'Learning pathways' }, { page: 'journey', label: 'My journey' }] },
  { title: 'I want to check a source', text: 'Trace a numbered Qur’an reference or follow a hadith-checking process before sharing.', pages: [{ page: 'quran-references', label: 'Qur’an reference' }, { page: 'hadith-guide', label: 'Hadith guide' }, { page: 'source-review', label: 'Source checker' }] },
  { title: 'I want to learn at my pace', text: 'Try a week of flexible, source-led study and find learning activities without scores or pressure.', pages: [{ page: 'journey', label: 'Study planner' }, { page: 'activities', label: 'Guided activities' }, { page: 'notebook', label: 'Private study notebook' }] },
  { title: 'I want to prepare a question', text: 'Write a focused question for AI learning or a qualified scholar, without sharing private information.', pages: [{ page: 'chat', label: 'Ask Zakaria AI' }, { page: 'scholar', label: 'Ask a scholar' }, { page: 'how-it-works', label: 'Understand limitations' }] },
  { title: 'I’m looking for mosque information', text: 'Use the local feed only when it is verified; otherwise check the actual mosque website.', pages: [{ page: 'jamaat', label: 'Prayer times' }, { page: 'updates', label: 'Community updates' }, { page: 'visitor', label: 'Visitor guide' }] },
];
export function StartHere({ onNavigate }: { onNavigate: (page: NavSection) => void }) {
  return <section className="page-content" aria-labelledby="start-title">
    <GuidedStart onNavigate={onNavigate} />
    <details className="zd-start-paths">
      <summary>Browse all starting paths <span aria-hidden="true">Show</span></summary>
      <div className="feature-banner"><span className="feature-banner-icon" aria-hidden="true">↗</span><div><h2 id="start-title">Choose a path directly</h2><p>Every option opens its own full page. No account required.</p></div></div>
    <div className="start-path-grid">{PATHS.map((path) => <article key={path.title} className="start-path-card"><h3>{path.title}</h3><p>{path.text}</p><div className="start-path-links">{path.pages.map(item => <button type="button" key={item.page} onClick={() => onNavigate(item.page)}>{item.label} <span aria-hidden="true">↗</span></button>)}</div></article>)}</div>
    </details>
    <ShareDemo />
    <div className="page-bottom-note"><h3>Before you begin</h3><p>Zakaria AI is an independent educational prototype. It is not a scholar or an official mosque channel. Avoid entering sensitive information. Local times and announcements are not displayed as verified until the configured source passes validation.</p><button type="button" className="page-outline-btn" onClick={() => onNavigate('help')}>Read Help & Privacy</button></div>
  </section>;
}
