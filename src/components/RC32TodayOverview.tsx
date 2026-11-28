import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {readTodaySnapshot,type SavedCourse,type TodaySnapshot} from "../features/rc32/todaySnapshot";

function currentSnapshot():TodaySnapshot {
  try { return readTodaySnapshot(window.localStorage) }
  catch { return {available:false,courses:[],dawah:null,invalidKeys:[],completed:0,total:0} }
}
function CourseCard({course}:{course:SavedCourse}){
 return <article className="rc32-course-card">
   <h2>{course.label}</h2>
   <progress max={3} value={course.completed} aria-label={course.label+" saved checklist progress"}/>
   <p>{course.nextTask}{course.nextTaskMinutes!==null&&<> · {course.nextTaskMinutes} min planned</>}</p>
   <p>{course.remainingMinutes} minutes planned for unchecked tasks</p>
   <small>{course.plannedMinutes} minutes planned, not verified practice</small>
   <p><Link to={"/learning-goals?course="+course.id}>Open {course.label} revision</Link></p>
   <p><Link to={"/revision?course="+(course.id==="alim"?"alimiyyah":course.id)}>Plan {course.label} calendar</Link></p>
 </article>;
}
/**
 * Native RC31 Today *component* parity candidate.
 * Today is a Home panel, not one of the 24 canonical RC31 route IDs.
 * This page NEVER writes, deletes or migrates a saved user record.
 */
export function RC32TodayOverview({embedded=false}:{embedded?:boolean}){
 const [state,setState]=useState<TodaySnapshot>(currentSnapshot);
 const [refreshed,setRefreshed]=useState(false);
 useEffect(()=>{
  const refresh=()=>{setState(currentSnapshot());setRefreshed(false)};
  const storage=(event:StorageEvent)=>{
   if(event.key===null||event.key==="zakaria_dawah_prep_v1"||
      event.key?.startsWith("zakaria_revision_session_v1_"))refresh();
  };
  const visibility=()=>{if(document.visibilityState==="visible")refresh()};
  window.addEventListener("storage",storage);
  window.addEventListener("zakaria-personal-record-updated",refresh);
  document.addEventListener("visibilitychange",visibility);
  return()=>{
    window.removeEventListener("storage",storage);
    window.removeEventListener("zakaria-personal-record-updated",refresh);
    document.removeEventListener("visibilitychange",visibility);
  };
 },[]);
 const refresh=()=>{setState(currentSnapshot());setRefreshed(true)};
 return <section className="rc32-tool rc32-today" aria-labelledby="rc32-today-title">
  <header className="rc32-today-header">
   <div><p className="rc32-eyebrow">PERSONAL OVERVIEW · ON THIS BROWSER</p>
    {embedded?<h2 id="rc32-today-title">Your learning at a glance</h2>:<h1 id="rc32-today-title">Your learning at a glance</h1>}
    <p>Saved study sessions and Dawah preparation. All checkmarks are self-reported, not teacher-verified, and are not a measure of faith or a religious qualification.</p></div>
   <button type="button" onClick={refresh}>Refresh overview</button>
  </header>
  {refreshed&&<p role="status">{!state.available?"Refresh attempted; browser storage is unavailable. No data was changed.":state.invalidKeys.length?"Overview refreshed with some unreadable records. No data was changed.":"Saved learning overview refreshed. No data was changed."}</p>}
  {!state.available?<p role="status" className="rc32-warning">Browser storage unavailable. Your saved overview cannot be displayed; nothing was changed.</p>:<>
   <div className="rc32-stats" aria-label="Saved learning statistics">
    <div><strong>{state.courses.length}</strong><span>Saved course sessions</span></div>
    <div><strong>{state.total?state.completed+" / "+state.total:"—"}</strong><span>Course task checkmarks</span></div>
    <div><strong>{state.dawah?state.dawah.completed+" / "+state.dawah.total:"—"}</strong><span>Dawah preparation checks</span></div>
   </div>
   {state.invalidKeys.length>0&&<p role="alert" className="rc32-warning">Some saved records could not be read. Nothing was changed; check your personal backups.</p>}
   {state.courses.length===0?
    <p>No compatible study sessions are saved on this website origin. Downloaded HTML files and hosted sites do not share localStorage automatically.</p>:
    <div className="rc32-courses" aria-label="Saved course sessions">
     {state.courses.slice(0,2).map(course=><CourseCard key={course.id} course={course}/>)}
     {state.courses.length>2&&<details className="rc32-more">
      <summary>Show more saved courses ({state.courses.length-2})</summary>
      <div className="rc32-courses-extra">{state.courses.slice(2).map(course=><CourseCard key={course.id} course={course}/>)}</div>
     </details>}
    </div>
   }
  </>}
   {state.courses.length>0&&<details className="rc32-workload">
    <summary>Compare planned revision minutes</summary>
    <p>These are minutes planned in your own saved sessions, not verified practice or a performance score.</p>
    <ul>{state.courses.map(course=><li key={course.id}>
      <span>{course.label}</span>
      <meter min={0} max={Math.max(1,...state.courses.map(item=>item.plannedMinutes))} value={course.plannedMinutes} aria-label={course.label+" planned minutes compared with other saved courses"}/>
      <strong>{course.plannedMinutes} min</strong>
    </li>)}</ul>
    <p>Combined planned time: <strong>{state.courses.reduce((sum,course)=>sum+course.plannedMinutes,0)} minutes</strong>.</p>
    <p>Planned time for unchecked tasks: <strong>{state.courses.reduce((sum,course)=>sum+course.remainingMinutes,0)} minutes</strong>. Checked tasks do not verify practice or attendance.</p>
   </details>}
  {!embedded&&<nav className="rc32-action-grid" aria-label="Learning next steps">
   <Link to="/learning-goals" className="rc32-native-action">Continue personal revision</Link>
   <Link to="/revision" className="rc32-native-action">Build a seven-day revision plan</Link>
   <Link to="/explore#explore" className="rc32-native-action">Explore learning pathways</Link>
   <Link to="/activities" className="rc32-native-action rc32-native-action-secondary">Dawah &amp; Tabligh</Link>
   <Link to="/salah" className="rc32-native-action rc32-native-action-secondary">Personal prayer timetable</Link>
   <Link to="/" className="rc32-native-action rc32-native-action-secondary">Back to home</Link>
  </nav>}
  {!embedded&&<p className="rc32-legacy-note">The React study and Dawah editors are partial migrations. Personal prayer timetables and seven-key encrypted backups use the recovered RC23 schema; exact RC31 parity remains unverified.</p>}
  {embedded&&<p className="rc32-legacy-note">Private overview only: native candidates and encrypted backups are available; exact original feature parity remains unverified.</p>}
 </section>;
}
