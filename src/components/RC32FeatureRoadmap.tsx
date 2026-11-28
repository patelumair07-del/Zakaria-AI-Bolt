import {useMemo,useState} from "react";
import {Link} from "react-router-dom";
import {IP_PERCENT,VP_PERCENT,LPR_PERCENT} from "../features/rc32/progress-rubric";
import originalCatalog from "../../PROJECT_VISION_100.json";
import extendedCatalog from "../../PROJECT_VISION_220.json";
import proposalCatalog from "../features/rc32/additional80.json";

type RoadmapRecord={
 id:string;category:string;title:string;detail:string;origin:string;status:string;cohort:"original"|"historical"|"additional";
 route?:string;acceptance?:string;authorizationRequired?:boolean;
 implementationEvidence?:string|{component?:string;test?:string;proof?:string}|null;
};
const records:RoadmapRecord[]=[
 ...originalCatalog.features.map(item=>({...item,cohort:"original" as const,detail:item.detail??"No further detail recorded."})), 
 ...extendedCatalog.items.map(item=>({...item,cohort:"historical" as const})), 
 ...proposalCatalog.features.map(item=>({...item,cohort:"additional" as const,origin:"additional concept cohort 11–18",detail:item.acceptance}))
];
const statusLabels:Record<string,string>={
 "linked-page":"Related route exists · parity unverified",
 "official-source":"External source link only",
 planned:"Planned",
 proposed:"Proposed",
 "prototype-tested":"Prototype tested · not production certified",
 "integrated-candidate":"Integrated candidate · acceptance incomplete"
};
const categories=Array.from(new Set(records.map(item=>item.category))).sort((a,b)=>a.localeCompare(b,"en-GB"));
const statuses=["linked-page","official-source","planned","proposed","prototype-tested","integrated-candidate"];
const cohorts=["original","historical","additional"] as const;
const cohortLabels:Record<typeof cohorts[number],string>={original:"Original requirements (100)",historical:"Historical proposals (120)",additional:"Further proposals (80)"};
export function RC32FeatureRoadmap(){
 const [term,setTerm]=useState("");
 const [category,setCategory]=useState("all");
 const [cohort,setCohort]=useState("all");
 const [status,setStatus]=useState("all");
 const [showAll,setShowAll]=useState(false);
 const normalized=term.trim().toLocaleLowerCase("en-GB");
 const matching=useMemo(()=>records.filter(item=>
  (cohort==="all"||item.cohort===cohort)&&
  (category==="all"||item.category===category)&&
  (status==="all"||item.status===status)&&
  (!normalized||[item.id,item.title,item.category,item.detail,item.route??"",item.acceptance??""].join(" ").toLocaleLowerCase("en-GB").includes(normalized))
 ),[category,cohort,status,normalized]);
 const counts=useMemo(()=>Object.fromEntries(statuses.map(key=>[key,records.filter(item=>item.status===key).length])),[]);
 const cohortCounts=useMemo(()=>Object.fromEntries(cohorts.map(key=>[key,records.filter(item=>item.cohort===key).length])),[]);
 const hasFilters=Boolean(term.trim())||category!=="all"||status!=="all"||cohort!=="all";
 const clearFilters=()=>{setTerm("");setCategory("all");setStatus("all");setCohort("all");setShowAll(false)};
 const visible=showAll?matching:matching.slice(0,40);
 return <section className="rc32-tool" aria-labelledby="rc32-roadmap-title">
  <p className="rc32-eyebrow">PLANNING CATALOGUE · NOT A COMPLETION CERTIFICATE</p>
  <h1 id="rc32-roadmap-title">Zakaria AI feature roadmap</h1>
  <p>The complete recovered catalogue is shown below: 100 original requirements, 120 later proposals and 80 further proposals. A related route or prototype does not prove that a feature is complete, safe or production-ready.</p>
  <div className="rc32-roadmap-summary" aria-label="Catalogue totals">
   <p><strong>{records.length}</strong> tracked entries · {originalCatalog.features.length} original requirements · {extendedCatalog.items.length} additional proposals · {proposalCatalog.features.length} newer proposals</p>
   <p>{counts["linked-page"]} related routes (parity unverified) · {counts["official-source"]} external-source references · {counts.planned+counts.proposed} planned/proposed · {counts["prototype-tested"]} prototype-tested · {counts["integrated-candidate"]} integrated candidates</p>
  </div>
  <p>Evidence coverage: IP {IP_PERCENT}% · VP {VP_PERCENT}% · LPR {LPR_PERCENT}%. These are separate internal weighted estimates, not feature-completion percentages or institutional approval.</p>
  <div className="rc32-roadmap-filters">
   <label className="rc32-roadmap-search">Search all 300 entries
    <input type="search" value={term} onChange={event=>{setTerm(event.target.value);setShowAll(false)}} placeholder="Search title, category, ID or detail"/>
   </label>
   <label>Catalogue cohort
    <select value={cohort} onChange={event=>{setCohort(event.target.value);setShowAll(false)}}>
     <option value="all">All cohorts (300)</option>
     {cohorts.map(value=><option key={value} value={value}>{cohortLabels[value]} · {cohortCounts[value]}</option>)}
    </select>
   </label>
   <label>Category
    <select value={category} onChange={event=>{setCategory(event.target.value);setShowAll(false)}}>
     <option value="all">All categories ({categories.length})</option>
     {categories.map(value=><option key={value} value={value}>{value}</option>)}
    </select>
   </label>
   <label>Status
    <select value={status} onChange={event=>{setStatus(event.target.value);setShowAll(false)}}>
     <option value="all">All statuses</option>
     {statuses.map(value=><option key={value} value={value}>{statusLabels[value]}</option>)}
    </select>
   </label>
  </div>
  {hasFilters&&<button type="button" className="rc32-roadmap-more" onClick={clearFilters}>Clear all filters</button>}
  <p role="status" aria-live="polite">{matching.length} of {records.length} entries match the current filters. Showing {visible.length}.</p>
  <div className="rc32-roadmap-groups">
   {visible.map(item=><article className="rc32-roadmap-item" key={item.id}>
    <div className="rc32-roadmap-item-head"><strong>{item.title}</strong><small>{item.id} · {item.category}</small></div>
    <p>{item.detail}</p>
    <small>{statusLabels[item.status]??item.status} · {item.origin}</small>
    {item.route&&<small>Recorded related route: /{item.route}. This is a historical association, not a parity certification.</small>}
    {item.authorizationRequired&&<small>Requires authorisation or specialist review before activation.</small>}
    {typeof item.implementationEvidence==="string"&&<small>Recorded implementation note: {item.implementationEvidence}</small>}
    {item.implementationEvidence&&typeof item.implementationEvidence==="object"&&<small>Evidence reference: {item.implementationEvidence.component??"component not specified"}; {item.implementationEvidence.proof??"proof details not specified"}</small>}
   </article>)}
  </div>
  {matching.length>40&&<button type="button" className="rc32-roadmap-more" onClick={()=>setShowAll(value=>!value)}>{showAll?"Show first 40 entries":`Show all ${matching.length} matching entries`}</button>}
  <p><Link to="/progress">View implementation and launch readiness</Link> · <Link to="/today">Your learning today</Link> · <Link to="/help">Help &amp; privacy</Link></p>
 </section>;
}
