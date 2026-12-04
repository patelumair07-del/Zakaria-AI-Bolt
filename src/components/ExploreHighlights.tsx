import type { NavSection } from '../features/navigation/full-tabs';
import { TablighLearningPath } from './TablighLearningPath';

const collections: ReadonlyArray<{ title: string; summary: string; icon: string; links: { page: NavSection; label: string }[] }> = [
  { title: 'Qur’an & hadith sources', summary: 'Start from a traceable reference, then read context before relying on explanations.', icon: '◈', links: [{ page: 'quran-references', label: 'Find a Qur’an reference' }, { page: 'hadith-guide', label: 'Hadith study guide' }, { page: 'source-review', label: 'Source checker' }] },
  { title: 'Learn at your pace', summary: 'Use small, optional learning prompts; progress never claims to measure religious merit.', icon: '✦', links: [{ page: 'journey', label: 'My study plan' }, { page: 'activities', label: 'Guided activities' }, { page: 'learning-goals', label: 'Learning goals' }] },
  { title: 'Salah & daily practice', summary: 'Browse study resources without publishing private worship information.', icon: '◷', links: [{ page: 'salah', label: 'Private salah tracker' }, { page: 'duas', label: 'Daily duas' }, { page: 'deen-tools', label: 'Deen tools' }] },
  { title: 'Mosque & community', summary: 'Follow dated official information only when validated; ask a qualified scholar for personal rulings.', icon: '⌂', links: [{ page: 'updates', label: 'Community hub' }, { page: 'visitor', label: 'Visitor guide' }, { page: 'scholar', label: 'Prepare a scholar question' }] },
  { title: 'Student learning', summary: 'Organise Hifz, Alimiyyah, Sanatayn, Qur’an and Arabic study with private, teacher-aware revision tools.', icon: '✧', links: [{ page: 'learning-goals', label: 'Student Study Hub' }, { page: 'notebook', label: 'Private study notebook' }, { page: 'journey', label: 'Personal study plan' }] },
  { title: 'Da’wah & Tabligh', summary: 'Explore respectful da’wah, the Six Points, Five Masjid A’maals and careful source-checking. Confirm local arrangements through official channels.', icon: '⌖', links: [{ page: 'start-here', label: 'Explore starting pathways' }, { page: 'chat', label: 'Ask a Deen question' }, { page: 'source-review', label: 'Check a source before sharing' }] },
];
export function ExploreHighlights({ onNavigate, onPrepareChat }: { onNavigate: (page: NavSection) => void; onPrepareChat: (prompt: string) => void }) {
  return <section className="page-content" aria-labelledby="v104-explore-title">
    <p className="full-page-kicker">Featured collections</p>
    <h2 id="v104-explore-title">Choose what you want to learn</h2>
    <p className="page-muted">Explore six guided collections across the existing full-page tools. No new account, personal data or automatic chat request required.</p>
    <div className="v104-collections">{collections.map(collection => <article className="v104-collection" key={collection.title}>
      <span className="v104-collection-icon" aria-hidden="true">{collection.icon}</span><h3>{collection.title}</h3><p>{collection.summary}</p>
      <div className="start-path-links">{collection.links.map(link => <button type="button" key={link.page} onClick={() => onNavigate(link.page)}>{link.label}<span aria-hidden="true">↗</span></button>)}</div>
    </article>)}</div>
    <TablighLearningPath onPrepareChat={onPrepareChat} />
  </section>;
}
