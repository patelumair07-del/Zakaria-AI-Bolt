import { useState } from "react";
import type { NavSection } from "../features/navigation/full-tabs";
import { filterVision, ORIGINAL_VISION_100, VISION_CATEGORIES, visionCounts } from "../features/original-vision/feature-register";
/** A transparent backlog, not 100 completed capabilities. */
export function OriginalVisionLibrary({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const matches = filterVision(query, category);
  const counts = visionCounts();
  return <section className="v153-original-vision page-content" aria-labelledby="v153-vision-heading">
    <p className="full-page-kicker">ORIGINAL ZAKARIA AI VISION</p>
    <h2 id="v153-vision-heading">100 tracked features. Nothing quietly forgotten.</h2>
    <p>Recovered from earlier plans and marked proposals. A link to an existing page <strong>does not mean every feature is finished</strong>. Planned work is visible instead of being silently dropped.</p>
    <div className="v153-vision-totals" role="status">
      <span><strong>{counts.total}</strong> requirements tracked</span>
      <span><strong>{counts.linked}</strong> linked to a related page</span>
      <span><strong>{counts.external}</strong> official source links</span>
      <span><strong>{counts.planned}</strong> no page yet</span>
    </div>
    <div className="v153-vision-controls">
      <label htmlFor="v153-vision-query">Search the original feature plan</label>
      <input type="search" id="v153-vision-query" value={query} autoComplete="off" onChange={event => setQuery(event.target.value)} placeholder="Try Rida, salah, Hifz, accounts…" />
      <label htmlFor="v153-vision-category">Feature group</label>
      <select id="v153-vision-category" value={category} onChange={event => setCategory(event.target.value)}>
        <option value="all">All groups</option>
        {VISION_CATEGORIES.map(group => <option key={group} value={group}>{group}</option>)}
      </select>
      <p role="status" aria-live="polite">Showing {matches.length} of {ORIGINAL_VISION_100.length} tracked requirements.</p>
    </div>
    <div className="v153-vision-grid">
      {matches.map(feature => <article key={feature.id} className="v153-vision-card">
        <span className="v153-vision-code">{feature.id} · {feature.category}</span>
        <h3>{feature.title}</h3>
        <p>{feature.detail}</p>
        <div className="v153-vision-meta"><span>{feature.origin === "proposed" ? "New extension" : "Earlier project scope"}</span><span>{feature.status === "linked-page" ? "Related page exists" : feature.status === "official-source" ? "Official site link" : "Planned / not built"}</span></div>
        {feature.route && <button type="button" onClick={() => onNavigate(feature.route!)}>Open related page <span aria-hidden="true">↗</span></button>}
        {feature.officialUrl && <a href={feature.officialUrl} target="_blank" rel="noopener noreferrer">View official source <span aria-hidden="true">↗</span></a>}
      </article>)}
    </div>
    {matches.length === 0 && <p role="status">No matching requirements. Change the search or group.</p>}
    <p className="v153-vision-caution">This catalog is a development inventory, not a launch checklist, official school enrolment service, or proof that an AI model, notifications or recordings are live. Zakaria AI remains independent and educational.</p>
  </section>;
}
