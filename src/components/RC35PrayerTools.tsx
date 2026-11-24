
import {Link} from "react-router-dom";
import {ManualSalahReminders} from "./ManualSalahReminders";
export function RC35PrayerTools({jamaat=false}:{jamaat?:boolean}){
 return <section className="rc32-tool">
  <p className="rc32-eyebrow">RECOVERED EARLIER NATIVE TOOL · NOT RC31 PARITY</p>
  <h1>{jamaat?"Jamaat and prayer sources":"Salah planning"}</h1>
  <p>No live or authorised timetable is configured. Beginning times and congregation times are different; never substitute one for the other. Jumuah times must be confirmed separately.</p>
  <p><a href="https://www.zakariamasjid.org.uk/salaat-timetable" target="_blank" rel="noopener noreferrer">Check the dated masjid timetable</a> · <Link to={"/legacy-fallback?route="+(jamaat?"jamaat":"salah")}>Original preserved route</Link></p>
  {!jamaat&&<ManualSalahReminders/>}
  <p>{jamaat?<Link to="/salah">Manual Salah beginning-time planner</Link>:<Link to="/jamaat">Jamaat source information</Link>} · <Link to="/">Home</Link></p>
  <p>The older native reminder implementation has been restored without touching the RC31 portable prayer record. Its settings remain session-only and are excluded from encrypted backups.</p>
 </section>
}
