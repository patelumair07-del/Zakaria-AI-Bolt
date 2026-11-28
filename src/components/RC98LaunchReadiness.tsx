import {RELEASE_GATES} from "../features/rc60/releaseGate.mjs";
import {Link} from "react-router-dom";

/** Current-candidate checklist. Historical evidence is deliberately not promoted to a pass. */
export function RC98LaunchReadiness(){
 return <section className="rc98-launch" aria-labelledby="rc98-launch-title">
  <p className="rc32-eyebrow">CURRENT CANDIDATE · FAIL-CLOSED REGISTER</p>
  <h2 id="rc98-launch-title">RC98 launch gates</h2>
  <p>Each gate needs evidence for the exact candidate being considered. Older release reports, route rendering, estimates and draft PR status do not count as current acceptance.</p>
  <p className="rc98-launch-hosting"><strong>Hosting discrepancy found:</strong> the public <a href="https://zakariaai.netlify.app/" target="_blank" rel="noreferrer">Netlify site</a> currently identifies itself as a Community Concept Preview with scripted examples and in-memory demo interactions. That does not match this repository's React entry page. Its deployment repository and commit are not yet verified.</p>
  <ol className="rc98-launch-list">{RELEASE_GATES.map(gate=><li key={gate.id}>
   <div><strong>{gate.label}</strong><span>Not verified for current candidate</span></div>
   <small>Gate ID: {gate.id}</small>
  </li>)}</ol>
  <p className="rc98-launch-blocked" role="note"><strong>Release blocked.</strong> No current-candidate evidence has been accepted by this register. Even a complete checklist would still require independent evidence authentication and explicit release-owner approval.</p>
  <p><Link to="/help">Read help and privacy notes</Link> · <Link to="/roadmap">Review the feature roadmap</Link></p>
 </section>;
}
