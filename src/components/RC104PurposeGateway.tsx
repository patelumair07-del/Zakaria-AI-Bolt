import { Link } from "react-router-dom";
import { HomeQuickFind } from "./HomeQuickFind";

const learningLinks = [
  ["/start-here", "Start learning"],
  ["/daily-deen", "Daily Deen"],
  ["/quran-references", "Qur’an references"],
  ["/scholar", "Prepare a scholar question"],
  ["/source-review", "Review a source"],
  ["/learning-goals", "Personal study workspace"],
  ["/revision", "Revision planner"],
  ["/my-progress", "My learning progress"],
  ["/activities", "Dawah & Tabligh preparation"],
  ["/notebook", "Private notebook"],
  ["/backup", "Encrypted backups"],
] as const;

const communityLinks = [
  ["/updates", "Community and education directory"],
  ["/visitor", "Prepare a visit"],
  ["/salah", "Salah planning"],
  ["/jamaat", "Jamaat source information"],
] as const;

/** A two-pillar front door: general learning is kept distinct from local source links. */
export function RC104PurposeGateway() {
  return (
    <section className="rc104-purpose-gateway" aria-labelledby="rc104-purpose-title">
      <header className="rc104-purpose-heading">
        <p className="rc32-eyebrow">A CLEARER WAY TO USE ZAKARIA AI</p>
        <h2 id="rc104-purpose-title">What brings you here?</h2>
        <p>One place for Islamic learning and useful community links — with the two kinds of information kept distinct.</p>
      </header>

      <div className="rc104-purpose-grid">
        <article className="rc104-purpose-card rc104-learning-card" aria-labelledby="rc104-learning-title">
          <p className="rc104-purpose-kicker">01 · GENERAL ISLAMIC LEARNING</p>
          <h3 id="rc104-learning-title">Learn, understand and build your knowledge</h3>
          <p>Explore learning pathways, personal study tools, Qur’an reference resources and ways to prepare questions for a qualified scholar.</p>
          <div className="rc104-purpose-actions">
            <Link className="rc104-primary-link" to="/start-here">Start learning</Link>
            <Link className="rc104-secondary-link" to="/#explore">Explore the five pathways</Link>
          </div>
          <p className="rc104-boundary-note">Learning tools support study. They do not issue fatwas or replace qualified scholarly guidance.</p>
        </article>

        <article className="rc104-purpose-card rc104-community-card" aria-labelledby="rc104-community-title">
          <p className="rc104-purpose-kicker">02 · ZAKARIA COMMUNITY</p>
          <h3 id="rc104-community-title">Find the right community information</h3>
          <p>Browse public Zakaria website references, education routes including Rida Boys and Rida Girls, and practical visitor preparation.</p>
          <div className="rc104-purpose-actions">
            <Link className="rc104-primary-link" to="/updates">Browse community sources</Link>
            <Link className="rc104-secondary-link" to="/visitor">Prepare a visit</Link>
          </div>
          <p className="rc104-boundary-note">Local details must be checked against the original source. This independent preview has no authorised live timetable or announcements feed.</p>
        </article>
      </div>

      <div className="rc104-quick-tools" aria-label="Quick access">
        <HomeQuickFind />
        <Link to="/ask">Ask Zakaria AI · preview</Link>
      </div>

      <details className="rc104-more-tools">
        <summary>More tools and personal spaces</summary>
        <div className="rc104-more-groups">
          <section aria-labelledby="rc104-more-learning">
            <h3 id="rc104-more-learning">Learning and personal study</h3>
            <nav aria-label="Learning and personal study tools">
              {learningLinks.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
            </nav>
          </section>
          <section aria-labelledby="rc104-more-community">
            <h3 id="rc104-more-community">Community and practical information</h3>
            <nav aria-label="Community and practical information tools">
              {communityLinks.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
            </nav>
          </section>
          <section aria-labelledby="rc104-more-platform">
            <h3 id="rc104-more-platform">About the project</h3>
            <nav aria-label="Project information">
              <Link to="/about">About Zakaria AI</Link>
              <Link to="/how-it-works">How it works</Link>
              <Link to="/help">Help and privacy</Link>
              <Link to="/roadmap">Development roadmap</Link>
              <Link to="/tools">All learning tools</Link>
              <Link to="/today">Today overview</Link>
            </nav>
          </section>
        </div>
        <p className="rc104-preview-note">Project note: this React candidate is independent of the preserved RC31 offline application. Browser records do not automatically move between website origins. Live AI, official publishing and institutional approval are not established.</p>
      </details>
    </section>
  );
}
