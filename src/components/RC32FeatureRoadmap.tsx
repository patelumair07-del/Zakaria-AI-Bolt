import {useMemo,useState} from "react";
import {Link} from "react-router-dom";
import {IP_PERCENT,VP_PERCENT,LPR_PERCENT} from "../features/rc32/progress-rubric";
import proposalCatalog from "../features/rc32/additional80.json";

const features=proposalCatalog.features;
const categories=Array.from(new Set(features.map(f=>f.category)));
export function RC32FeatureRoadmap(){
 const [term,setTerm]=useState("");
 const normalized=term.trim().toLocaleLowerCase("en-GB");
 const matching=useMemo(()=>features.filter(feature=>!normalized ||
  (feature.title+" "+feature.category+" "+feature.acceptance+" "+feature.id).toLocaleLowerCase("en-GB").includes(normalized)),[normalized]);
 return <section className="rc32-tool" aria-labelledby="rc32-roadmap-title">
  <p className="rc32-eyebrow">PLANNING CATALOGUE · CANDIDATES ARE NOT CERTIFIED</p>
  <h1 id="rc32-roadmap-title">Additional 80 feature proposals</h1>
  <p>These are ideas added to the existing 220-record catalogue, making a 300-item <strong>planning catalogue</strong>, not 300 implemented features. The original 220 records are preserved separately.</p>
  <p>IP {IP_PERCENT}% · VP {VP_PERCENT}% evidence coverage · LPR {LPR_PERCENT}%. Sensitive or official features need appropriate review and authorisation.</p>
  <label className="rc32-roadmap-search">Search new proposals
   <input type="search" value={term} onChange={event=>setTerm(event.target.value)} placeholder="Search features or requirements" aria-describedby="rc32-roadmap-count"/>
  </label>
  <p id="rc32-roadmap-count" role="status">{matching.length} of 80 ideas displayed. {features.filter(f=>f.status==="prototype-tested").length} tested previews, {features.filter(f=>f.status==="integrated-candidate").length} integrated candidates, {features.filter(f=>f.status==="proposed").length} still proposed; 0 production-certified.</p>
  <div className="rc32-roadmap-groups">
  {categories.map(category=>{
   const items=matching.filter(feature=>feature.category===category);
   if(!items.length)return null;
   return <details key={category} className="rc32-roadmap-group">
    <summary>{category} ({items.length})</summary>
    <ol>{items.map(feature=><li key={feature.id}>
      <div className="rc32-roadmap-item-head"><strong>{feature.title}</strong><small>{feature.status==="prototype-tested"?"Tested preview":feature.status==="integrated-candidate"?"Integrated candidate":"Proposed"} · {feature.id}</small></div>
      <p>{feature.acceptance}</p>
      {feature.authorizationRequired&&<small>Requires authorisation or specialist review before activation</small>}
      {feature.status==="prototype-tested"&&<small>Implemented as a local, read-only preview; not production certified</small>}
      {feature.status==="integrated-candidate"&&typeof feature.implementationEvidence==="string"&&<small>{feature.implementationEvidence}</small>}
     </li>)}</ol>
   </details>
  })}
  </div>
  <p><Link to="/progress">View weighted implementation and launch readiness</Link> · <Link to="/today">Your learning today</Link></p>
 </section>;
}
