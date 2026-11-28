import {Link} from "react-router-dom";
export function HelpPrivacyCentre(){
 return <section className="rc32-tool" aria-labelledby="help-privacy-title">
  <p className="rc32-eyebrow">INDEPENDENT PREVIEW · HELP AND PRIVACY</p>
  <h1 id="help-privacy-title">Help &amp; Privacy</h1>
  <p>Zakaria AI is an independent learning companion preview. It is not an official masjid service, a replacement for a qualified teacher or scholar, or an emergency service.</p>
  <h2>Using the preview</h2>
  <ul>
   <li>Use <Link to="/tools">All tools</Link> to find the available learning, revision and personal-planning areas.</li>
   <li>Use <Link to="/roadmap">the feature roadmap</Link> to see the distinction between proposals, related routes, prototypes and integrated candidates.</li>
   <li>Use <Link to="/legacy-fallback">the preserved application directory</Link> to access destinations that have not been independently parity-certified in this React preview.</li>
  </ul>
  <h2>Privacy and saved information</h2>
  <ul>
   <li>Personal learning records in this preview may be stored in this browser's local storage. They are not automatically synchronised to an account.</li>
   <li>Do not enter sensitive personal, student, health or safeguarding information into this preview.</li>
   <li>Signing in to a staging account does not upload local study records. Staging accounts are for disposable testing only.</li>
   <li>Before clearing browser data, review <Link to="/backup">encrypted backup options</Link>. Not every local record is necessarily covered by the same backup format.</li>
   <li>Use <Link to="/account">Account and privacy controls</Link> to inspect available session and local-record controls. Read each confirmation carefully before removing data.</li>
  </ul>
  <h2>AI answers and religious questions</h2>
  <p>The normal chat preview may use local demonstration behaviour. A live staging request, where explicitly enabled, is a separate action. Do not treat generated text as a fatwa, scholarly ruling or verified religious source. Check important questions with a qualified scholar and consult the cited source directly.</p>
  <h2>Community information</h2>
  <p>Community listings and local information should be checked against their original sources. This preview does not establish an authorised live announcements feed, official prayer timetable or institutional endorsement.</p>
  <h2>Need to report a problem?</h2>
  <p>This preview does not currently provide a verified support inbox or automatic report submission. Avoid putting private information into public issue reports.</p>
  <p><Link to="/">Return home</Link> · <Link to="/tools">All tools</Link> · <Link to="/account">Account</Link></p>
 </section>;
}
