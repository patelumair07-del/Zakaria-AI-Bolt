import {Link} from "react-router-dom";
import {implementation,launch,IP_PERCENT,LPR_PERCENT,type ScoreRow} from "../features/rc32/progress-rubric";
function Metric({name,short,value,rows}:{name:string;short:string;value:number;rows:readonly ScoreRow[]}){
 return <section className="rc32-score" aria-label={name}>
  <div className="rc32-score-heading"><div><strong>{short}</strong><small>{name}</small></div><strong className="rc32-score-percent">{value}%</strong></div>
  <progress max={100} value={value} aria-label={name+" planning estimate"}/>
  <details><summary>Evidence and remaining milestones</summary>
    <ul>{rows.map(row=><li key={row.id}><strong>{row.title} — {row.earned}/{row.weight} points</strong><p>{row.detail}</p></li>)}</ul>
  </details>
 </section>;
}
export function RC32ProgressDashboard(){
 return <section className="rc32-tool" aria-labelledby="rc32-progress-title">
  <p className="rc32-eyebrow">ZAKARIA AI · DEVELOPMENT ESTIMATES · 23 NOV 2026</p>
  <h1 id="rc32-progress-title">Implementation &amp; launch readiness</h1>
  <p>The percentages below come from the original RC32 weighted planning criteria, not a count of 220 proposed features or an independent production audit.</p>
  <div className="rc32-progress-grid">
   <Metric name="Implementation Progress" short="IP" value={IP_PERCENT} rows={implementation}/>
   <Metric name="Launch Production Readiness" short="LPR" value={LPR_PERCENT} rows={launch}/>
  </div>
  <p role="note">The existing Bolt React build now passes CI, but the complete 24-route RC31 migration, authorised live AI, real account-isolation testing and committee approval are still outstanding.</p>
  <p><Link to="/today">Open Today overview</Link> · <Link to="/roadmap">Browse 80 new proposals</Link> · <Link to="/">Back to home</Link></p>
 </section>;
}
