/** Shared editorial additions for the seven independent main pages.
 * The same JSON is rendered into the offline HTML and installable PWA by
 * scripts/sync-v126-seven-pages.mjs. No live claims or private storage.
 */
import depthData from '../data/seven-page-depth.json';
import type { NavSection } from '../features/navigation/full-tabs';

type PageDepth = {
  eyebrow: string;
  heading: string;
  introduction: string;
  cards: Array<{ icon: string; title: string; body: string; destination: string; action: string }>;
  checklist: string[];
  faq: Array<{ q: string; a: string }>;
};

export function SevenPageDepth({ current, onNavigate }: { current: NavSection; onNavigate: (page: NavSection) => void }) {
  const data: PageDepth | undefined = (depthData as Record<string, PageDepth>)[current];
  if (!data) return null;
  return (
    <section className="page-depth page-content" aria-labelledby={`page-depth-title-${current}`}>
      <div className="page-depth-heading">
        <p className="full-page-kicker">{data.eyebrow}</p>
        <h2 id={`page-depth-title-${current}`}>{data.heading}</h2>
        <p>{data.introduction}</p>
      </div>
      <div className="page-depth-grid">
        {data.cards.map(card => <article className="page-depth-card" key={card.title}>
          <span className="page-depth-index" aria-hidden="true">{card.icon}</span>
          <h3>{card.title}</h3>
          <p>{card.body}</p>
          <button type="button" onClick={() => onNavigate(card.destination as NavSection)}>{card.action} <span aria-hidden="true">↗</span></button>
        </article>)}
      </div>
      <div className="page-depth-bottom">
        <section className="page-depth-check" aria-labelledby={`page-depth-check-${current}`}>
          <h3 id={`page-depth-check-${current}`}>Before you move on</h3>
          <p>Three reminders to help you make the most of this page.</p>
          <ul>{data.checklist.map(item => <li key={item}>{item}</li>)}</ul>
        </section>
        <section className="page-depth-faq" aria-labelledby={`page-depth-faq-${current}`}>
          <h3 id={`page-depth-faq-${current}`}>Common questions</h3>
          {data.faq.map(entry => <details key={entry.q}><summary>{entry.q}</summary><p>{entry.a}</p></details>)}
        </section>
      </div>
      <p className="page-depth-disclaimer">Independent Islamic-learning project · Not a scholar or an official mosque noticeboard · Verify sources and changing local details.</p>
    </section>
  );
}
