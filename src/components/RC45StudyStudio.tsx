import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {COURSES,COURSE_NAMES,draftExport,type CourseId} from "../features/rc32/legacyRecords";
import {localDateString} from "../features/rc32/revisionCalendar";
import {readStudyInputs,studyInputsUnchanged} from "../features/rc45/studyInputs";
import {buildStudyPlan,makePlanText,type StudyPlan,type StudySettings} from "../features/rc45/studyPlan.mjs";
import {sessionStatus,subscribeSession} from "../features/rc35/stagingSession";
const defaultBudget=[30,30,30,30,30,30,30];
export function RC45StudyStudio(){
 const [session,setSession]=useState(sessionStatus),[snapshot,setSnapshot]=useState<ReturnType<typeof readStudyInputs>|null>(null);
 const [courses,setCourses]=useState<CourseId[]>([]),[date,setDate]=useState(localDateString),[budgets,setBudgets]=useState(defaultBudget);
 const [strategy,setStrategy]=useState<StudySettings["strategy"]>("balanced"),[block,setBlock]=useState(15);
 const [plan,setPlan]=useState<StudyPlan|null>(null),[status,setStatus]=useState("Load your saved revision records to begin.");
 useEffect(()=>subscribeSession(()=>{setSession(sessionStatus());setSnapshot(null);setCourses([]);setPlan(null);setStatus("Session changed. Load guest study records again only when signed out.")}),[]);
 useEffect(()=>{const listener=(e:StorageEvent)=>{if(e.key===null||e.key.startsWith("zakaria_revision_session_v1_")){setPlan(null);setSnapshot(null);setCourses([]);setStatus("Saved study data changed. Reload records before generating a new plan.")}};window.addEventListener("storage",listener);return()=>window.removeEventListener("storage",listener)},[]);
 function load(){
  if(sessionStatus()!=="signed-out")return;
  try{const next=readStudyInputs(window.localStorage);setSnapshot(next);setCourses(next.present);setPlan(null);setStatus("Loaded readable saved records. Missing and unreadable courses are not scheduled.")}
  catch{setSnapshot(null);setCourses([]);setPlan(null);setStatus("Local storage unavailable. Nothing was changed.")}
 }
 function invalidate(){setPlan(null);setStatus("Settings changed. Generate a fresh preview.")}
 function checkCurrent(){
  let unchanged=false;try{unchanged=!!snapshot&&studyInputsUnchanged(window.localStorage,snapshot.baseline,courses)}catch{}
  if(sessionStatus()!=="signed-out"||!unchanged){setPlan(null);setStatus("Saved records or session changed. Reload before continuing.");return false}return true;
 }
 function generate(){
  try{if(!snapshot||!courses.length||!checkCurrent())return;
   const result=buildStudyPlan(snapshot.tasks,{start:date,budgets,courses,strategy,block});setPlan(result);setStatus("Preview ready. Your saved study records remain unchanged.")}
  catch(e){setPlan(null);setStatus(e instanceof Error?e.message:"Unable to plan.")}
 }
 function exportPlan(){try{if(plan&&checkCurrent()){draftExport("zakaria-seven-day-revision.txt",makePlanText(plan,COURSE_NAMES));setStatus("Private plaintext plan exported. No records were saved or sent.")}}catch{setPlan(null);setStatus("Export unavailable. No records changed.")}}
 return <section className="rc37-learning-card" aria-labelledby="rc45-studio-title"><h2 id="rc45-studio-title">Adaptive seven-day study studio</h2>
 <p>Build a personal revision schedule from unfinished saved tasks across your courses. Set available minutes for each day and choose whether to rotate between courses or follow a selected course order. This is a deterministic planner, not a teacher assessment or an AI-generated curriculum.</p>
 {session!=="signed-out"?<p>Guest study data is hidden while a staging account session is active.</p>:<>
 <button type="button" onClick={load}>Load saved study records</button>
 {snapshot&&<><p>{snapshot.present.length} readable courses · {snapshot.missing.length} not saved · {snapshot.blocked.length} unavailable</p>
 {!!snapshot.blocked.length&&<p role="alert">Unavailable records: {snapshot.blocked.map(c=>COURSE_NAMES[c]).join(", ")}. They will not be overwritten or included.</p>}
 {!!snapshot.missing.length&&<p>Not saved: {snapshot.missing.map(c=>COURSE_NAMES[c]).join(", ")}. <Link to="/learning-goals">Set up revision tasks</Link> first if desired.</p>}
 <fieldset className="rc32-check-grid"><legend>Include saved courses</legend>{COURSES.map(c=><label key={c}><input type="checkbox" disabled={!snapshot.present.includes(c)} checked={courses.includes(c)} onChange={e=>{setCourses(v=>e.target.checked?[...v,c]:v.filter(x=>x!==c));invalidate()}}/>{COURSE_NAMES[c]}</label>)}</fieldset>
 <fieldset className="rc32-check-grid"><legend>Plan settings</legend><label>First study date<input type="date" value={date} min="2025-01-01" max="2100-12-25" onChange={e=>{setDate(e.target.value);invalidate()}}/></label>
 <label>Course scheduling<select value={strategy} onChange={e=>{setStrategy(e.target.value as StudySettings["strategy"]);invalidate()}}><option value="balanced">Rotate between courses</option><option value="course-first">Finish each selected course in order</option></select></label>
 <p>Selected course order: {courses.map(c=>COURSE_NAMES[c]).join(" → ")||"None"}. Deselect and reselect to move a course to the end.</p>
 <label>Maximum continuous block<select value={block} onChange={e=>{setBlock(Number(e.target.value));invalidate()}}>{[15,30,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>
 <button type="button" onClick={()=>{setBudgets([30,30,30,30,30,30,30]);invalidate()}}>30 minutes each day</button><button type="button" onClick={()=>{setBudgets([30,30,30,30,30,0,0]);invalidate()}}>First five days only</button>
 {budgets.map((n,i)=><label key={i}>Day {i+1} available minutes<select value={n} onChange={e=>{setBudgets(v=>v.map((x,j)=>j===i?Number(e.target.value):x));invalidate()}}>{Array.from({length:37},(_,j)=>j*5).map(m=><option key={m}>{m}</option>)}</select></label>)}</fieldset>
 <button type="button" disabled={!courses.length} onClick={generate}>Generate study schedule</button>
 {plan&&<div aria-label="Generated study schedule"><h3>Review your schedule</h3><p>{plan.planned} of {plan.total} unfinished minutes planned · {plan.unscheduled} unscheduled · {plan.capacity} available minutes</p><progress value={plan.planned} max={Math.max(plan.total,1)} aria-label="Scheduled minutes"/><section aria-label="Course workload breakdown"><h4>Workload by course</h4><ul>{plan.courseTotals.map(row=><li key={row.course}><strong>{COURSE_NAMES[row.course]}</strong>: {row.plannedMinutes} / {row.totalMinutes} min planned · {row.remainingMinutes} min remaining <progress value={row.plannedMinutes} max={Math.max(row.totalMinutes,1)} aria-label={COURSE_NAMES[row.course]+" scheduled workload"}/></li>)}</ul><p>Completed tasks are excluded. These figures are planning estimates based on the saved task durations.</p></section>{plan.total===0&&<p>No unfinished tasks in the selected saved records.</p>}
 {plan.days.map(d=><details key={d.date}><summary>{d.date} · {d.planned}/{d.budget} minutes</summary>{d.blocks.length?<ul>{d.blocks.map((b,i)=><li key={i}>{COURSE_NAMES[b.course]}: {b.label} — {b.minutes} min (task {b.totalMinutes} min)</li>)}</ul>:<p>No blocks planned.</p>}<p>{d.free} minutes unallocated.</p></details>)}
 {!!plan.remaining.length&&<><h3>Workload still to plan</h3><ul>{plan.remaining.map(r=><li key={r.course+":"+r.index}>{COURSE_NAMES[r.course]}: {r.label} — {r.minutes} min</li>)}</ul></>}
 <button type="button" onClick={exportPlan}>Export reviewed study plan</button><p>Export is a local plaintext file. It does not modify completion flags, create official class times or sync data.</p></div>}</>}
 </>}
 <p role="status">{status}</p></section>;
}
