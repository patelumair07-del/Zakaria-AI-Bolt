import {useState} from "react";
import {Link} from "react-router-dom";
import {SOURCE_REVIEW_DATE,searchSources} from "../features/rc52/websiteSources.mjs";
const gateway=[{to:"/salah",name:"Salaat & Jamaat",detail:"Personal planning and official timetable links"},{to:"/learning-goals",name:"Madrasah & learning",detail:"Hifz, Alimiyyah, Sanatayn and Arabic"},{to:"/updates",name:"Masjid & community",detail:"Public website resources and visit preparation"},{to:"/scholar",name:"Prepare a scholar question",detail:"Organise a question before seeking advice"}];
export function RC52CommunityGateway(){return <section className="rc52-community-gateway" aria-labelledby="rc52-gateway-title"><h2 id="rc52-gateway-title">Worship, education and community</h2><p>Find learning tools and public Zakaria website resources in one place.</p><nav className="rc52-gateway-grid" aria-label="Community and education shortcuts">{gateway.map(g=><Link key={g.to} to={g.to}><strong>{g.name}</strong><small>{g.detail}</small></Link>)}</nav><p className="rc52-source-note"><a href="https://zakariamasjid.org.uk/" target="_blank" rel="noopener noreferrer">Open the official Zakaria website</a> · Independent app; no official service booking or live timetable feed.</p></section>}
export function RC52SourceDirectory(){
 const [query,setQuery]=useState(""),[group,setGroup]=useState("all");
 const rows=searchSources(query,group);
 return <details className="rc52-source-directory"><summary>Public community source directory</summary><p>Existing Zakaria website links were reviewed {SOURCE_REVIEW_DATE}; each additional source shows its own review date. This is a link directory, not a live or authorised feed. Verify current arrangements on the original website. No personal application information is collected here.</p>
 <label>Search main website sources<input type="search" maxLength={100} value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Website source category<select value={group} onChange={e=>setGroup(e.target.value)}><option value="all">All website sources</option><option>Salah</option><option>Education</option><option>Community</option></select></label>
 <button type="button" onClick={()=>{setQuery("");setGroup("all")}}>Reset website source search</button><p role="status">{rows.length} website sources</p>
 <ul className="rc52-source-list">{rows.map(s=><li key={s.id}><strong>{s.title}</strong><p>{s.description}</p><small>Source link checked {s.reviewedOn||SOURCE_REVIEW_DATE} · not a live feed</small><a href={s.url} target="_blank" rel="noopener noreferrer">Open source: {s.title}</a></li>)}</ul>
 {!rows.length&&<p>No matching website sources. Try a different search.</p>}</details>
}
