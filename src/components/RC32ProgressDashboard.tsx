import {Link} from "react-router-dom";
import {RC45ReleasePath} from "./RC45ReleasePath";
import {RC49EvidencePanel} from "./RC49EvidencePanel";
import {implementation,launch,verification,IP_PERCENT,LPR_PERCENT,VP_PERCENT,type ScoreRow} from "../features/rc32/progress-rubric";
import {RC98LaunchReadiness} from "./RC98LaunchReadiness";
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
  <p className="rc32-eyebrow">ZAKARIA AI · HISTORICAL DEVELOPMENT ESTIMATES · 25 NOV 2026</p>
  <h1 id="rc32-progress-title">Implementation &amp; launch readiness</h1>
  <p>Implementation uses the original weighted criteria reassessed for integrated source. Verification measures a separate weighted evidence checklist, including historical and isolated tests; it is not a percentage of features tested. Launch readiness retains its operational gates. None is an independent production audit.</p>
  <div className="rc32-progress-grid">
   <Metric name="Implementation Progress" short="IP" value={IP_PERCENT} rows={implementation}/>
   <Metric name="Verification Progress · evidence coverage" short="VP" value={VP_PERCENT} rows={verification}/>
   <Metric name="Launch Production Readiness" short="LPR" value={LPR_PERCENT} rows={launch}/>
  </div>
  <RC98LaunchReadiness/>
  <RC49EvidencePanel/>
<p>Historical candidate evidence below records earlier RC50–RC52 snapshots only. It does not establish that the current recovery branch, latest commit, Netlify site or production deployment has passed those checks.</p>
  <section className="rc37-learning-card"><h2>RC50 independent build evidence</h2><p>223/223 RC49 files verified; locked Node 22 install, TypeScript, 1,452 tests and production build passed after test-command correction. Chromium passed 1,545 checks and 162/165 route visits; three same-document hash checks require retesting. Not a current deployment or final RC50 certification.</p></section>
  <section className="rc37-learning-card"><h2>RC51 Savile Town identity and independent acceptance</h2><p>232/232 candidate files verified. Locked Node 22 and 24 builds, 1,452 unit/Node tests per runtime and four Chromium suites (2,161 assertions) passed. Includes light/dark branding at four viewport widths. Recorded candidate evidence, not hosted production or physical-device acceptance.</p></section>
  <section className="rc37-learning-card"><h2>RC52 main website identity and public sources</h2><p>237/237 candidate files hash-verified. Node 22 locked build, 1,452 tests, 140 identity and source-directory checks, and 2,363 browser assertions passed. Nine dated public reference links; not an authorised live feed. Node 24 and physical device evidence remain separate.</p></section>
  <RC45ReleasePath/>
  <p role="note">All 24 original RC31 identities have mapped React destinations, but none is currently certified as parity-complete. Matching a URL or rendering a page does not prove the original feature set or saved-data format has been preserved. Exact original parity, authorised live AI, real account-isolation testing and committee approval remain outstanding.</p>
  <p><Link to="/today">Open Today overview</Link> · <Link to="/roadmap">Browse all 300 tracked entries</Link> · <Link to="/">Back to home</Link></p>
 </section>;
}
