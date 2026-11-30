
import {useSyncExternalStore} from "react";
import {sessionStatus,subscribeSession,stagingTimetableEnabled} from "../features/rc35/stagingSession";
import {RC63TimetableReview} from "./RC63TimetableReview";
import {RC48TimetableStudio} from "./RC48TimetableStudio";
import {RC42JamaatView} from "./RC42JamaatView";
import {Link} from "react-router-dom";
import {RC35PortablePrayerEditor} from "./RC35PortablePrayerEditor";
import {ManualSalahReminders} from "./ManualSalahReminders";
export function RC35PrayerTools({jamaat=false}:{jamaat?:boolean}){
 const status=useSyncExternalStore(subscribeSession,sessionStatus,()=>"signed-out" as const);
 return <section className="rc32-tool">
  <p className="rc32-eyebrow">RECOVERED EARLIER NATIVE TOOL · NOT RC31 PARITY</p>
  <h1>{jamaat?"Jamaat and prayer sources":"Salah planning"}</h1>
  <p>{stagingTimetableEnabled()?"No authorised timetable is configured.":"No live or authorised timetable is configured."} Beginning times and congregation times are different; never substitute one for the other. Jumuah times must be confirmed separately.</p>
  <p><a href="https://www.zakariamasjid.org.uk/salaat-timetable" target="_blank" rel="noopener noreferrer">Check the dated masjid timetable</a> · <a href="https://zakariamasjid.org.uk/" target="_blank" rel="noopener noreferrer">Current masjid homepage</a> · <Link to={"/legacy-fallback?route="+(jamaat?"jamaat":"salah")}>Original preserved route</Link></p>
  {status!=="signed-out"?<p>Guest prayer records and drafts are hidden during a staging account session. <Link to="/account">Manage account</Link></p>:jamaat?<RC42JamaatView/>:<><RC35PortablePrayerEditor/><RC48TimetableStudio/><ManualSalahReminders/></>}
  <RC63TimetableReview/>
  <p>{jamaat?<Link to="/salah">Manual Salah beginning-time planner</Link>:<Link to="/jamaat">Jamaat source information</Link>} · <Link to="/">Home</Link></p>
  <p>The older native reminder implementation remains session-only and excluded from backups. The separate personal dated timetable uses the recovered original record schema and optional encrypted export.</p>
 </section>
}
