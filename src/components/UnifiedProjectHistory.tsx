import {useState} from "react";
import {EXTENDED_VISION_120,EXTENDED_VISION_CATEGORIES,searchExtendedVision} from "../features/unification/extended-vision";
/** Truthful lineage: independent offline prototypes are not merged application releases. */
export const VERSION_LINES = [
 {line:"Main React/Bolt",span:"v105–v149",summary:"Historic code, source/privacy tests and site navigation; earlier work is not deleted by the standalone previews."},
 {line:"Main React/Bolt",span:"v150",summary:"Separate Hifz, Alimiyyah, Sanatayn and Arabic Student Study Hub."},
 {line:"Main React/Bolt",span:"v151–v152",summary:"Chat stop/context controls, self-revision; selected-course reset regression guard."},
 {line:"Main React/Bolt",span:"v153",summary:"100 tracked original-vision requirements and unmeasured IP/LPR bars."},
 {line:"Main React/Bolt",span:"v154",summary:"Recovered community directory and session-only Salah reminders; 120 extra proposed roadmap items."},
 {line:"Standalone prototype",span:"v1–v4",summary:"Offline HTML, broader chat experiments, student cards, timers, and a local optional provider demo. Not automatically in React."},
 {line:"Standalone prototype",span:"v5–v7",summary:"Original seven-page layout, Rida/masjid pages, five amaals and reminder ideas; v7 fixed unintended overnight study resets. Not a GitHub production version."}
] as const;
export function UnifiedProjectHistory(){
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState("all");
 const list=searchExtendedVision(query,category);
 return <section className="v154-history page-content" aria-labelledby="v154-history-title">
  <p className="full-page-kicker">ONE PROJECT · CLEAR VERSION HISTORY</p>
  <h2 id="v154-history-title">What each Zakaria AI version actually contributed</h2>
  <p>The HTML previews and React versions are separate release lines. This is a migration record, <strong>not a claim that every standalone feature has already been ported</strong>.</p>
  <div className="v154-history-grid">{VERSION_LINES.map(x=><article key={x.line+x.span}><small>{x.line}</small><h3>{x.span}</h3><p>{x.summary}</p></article>)}</div>
  <h2>120 additional ideas, alongside the original 100</h2>
  <p>220 requirements tracked across both registers. The original 100 retain their IDs, meaning and status. Every item below is <strong>proposed, not implemented</strong>, until independently verified.</p>
  <div className="v154-idea-controls"><label htmlFor="v154-idea-search">Search 120 new ideas</label>
    <input id="v154-idea-search" type="search" autoComplete="off" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try nursery, source, Hifz, reminders…" />
    <label htmlFor="v154-idea-category">Category</label><select id="v154-idea-category" value={category} onChange={e=>setCategory(e.target.value)}>
     <option value="all">All ten categories</option>{EXTENDED_VISION_CATEGORIES.map(x=><option value={x} key={x}>{x}</option>)}
    </select><p role="status" aria-live="polite">{list.length} of {EXTENDED_VISION_120.length} proposed ideas shown</p></div>
  <div className="v154-ideas-grid">{list.map(x=><article key={x.id}><small>{x.id} · {x.category}</small><h3>{x.title}</h3><p>{x.detail}</p><span>Proposed — not built</span></article>)}</div>
  {list.length===0&&<p>No matching ideas. Try another term.</p>}
 </section>;
}
