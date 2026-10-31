import { relatedPages } from '../features/navigation/related-pages';
import { tabForId, type NavSection } from '../features/navigation/full-tabs';
export function RelatedPages({ current, onNavigate }: { current: NavSection; onNavigate: (page: NavSection) => void }) {
  return <aside className="related-pages page-content" aria-label="Suggested next pages"><h2>Keep exploring</h2><p>Move between connected Deen tools without losing the current chat or account session.</p><div className="related-pages-grid">
    {relatedPages(current).map(id => <button key={id} type="button" onClick={() => onNavigate(id)}><span aria-hidden="true">{tabForId(id).icon}</span><strong>{tabForId(id).label}</strong><small>{tabForId(id).description}</small><span aria-hidden="true">↗</span></button>)}
  </div></aside>;
}
