import { useState } from "react";
import { TAB_GROUPS, type NavSection } from "../features/navigation/full-tabs";

/** Local-only feature search. No query is sent to a server or tracked. */
export function FeatureDirectory({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  const [query, setQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("all");
  const normalized = query.trim().toLocaleLowerCase("en-GB");
  const matches = (tab: { label: string; description: string }) =>
    !normalized || `${tab.label} ${tab.description}`.toLocaleLowerCase("en-GB").includes(normalized);
  const groups = TAB_GROUPS.filter((group) => (selectedGroup === "all" || selectedGroup === group.id) && group.tabs.some((tab) => tab.id !== "home" && matches(tab)));
  const count = groups.reduce((total, group) => total + group.tabs.filter(tab => tab.id !== "home" && matches(tab)).length, 0);
  return (
    <section className="feature-directory" aria-labelledby="features-title">
      <div className="feature-directory-intro">
        <p className="feature-directory-kicker">Explore Zakaria AI</p>
        <h2 id="features-title">Everything has its own space</h2>
        <p>Open a dedicated tab to focus on one thing at a time. Your conversation stays available when you switch tabs.</p>
      </div>
      <div className="directory-search">
        <label htmlFor="feature-search">Find a page or tool</label>
        <input id="feature-search" type="search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try Qur’an, prayer, community, privacy…" />
        <label htmlFor="feature-group-filter">Filter tools by topic</label>
        <select id="feature-group-filter" value={selectedGroup} onChange={(event) => setSelectedGroup(event.target.value)}>
          <option value="all">All topics</option>
          {TAB_GROUPS.map((group) => <option key={group.id} value={group.id}>{group.label}</option>)}
        </select>
        <button type="button" className="directory-clear-btn" disabled={!query && selectedGroup === "all"}
          onClick={() => { setQuery(""); setSelectedGroup("all"); }}>Clear filters</button>
        <p role="status" aria-live="polite">{count} matching {count === 1 ? "page" : "pages"} — search runs only in this browser.</p>
      </div>
      {groups.map((group) => (
        <div className="feature-directory-group" key={group.id}>
          <h3>{group.label}</h3>
          <div className="feature-directory-grid">
            {group.tabs.filter((tab) => tab.id !== "home" && matches(tab)).map((tab) => (
              <button type="button" key={tab.id} className="feature-directory-card" onClick={() => onNavigate(tab.id)}>
                <span className="feature-directory-icon" aria-hidden="true">{tab.icon}</span>
                <span><strong>{tab.label}</strong><small>{tab.description}</small></span>
                <span className="feature-directory-arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {count === 0 && <p className="directory-empty" role="status">No matching pages. Try another term or use Clear filters to see every tool.</p>}
      <p className="feature-directory-safety">Zakaria AI is an independent educational project, not an official mosque service or a substitute for qualified scholars. Live local information is displayed only when the relevant source checks succeed.</p>
    </section>
  );
}
