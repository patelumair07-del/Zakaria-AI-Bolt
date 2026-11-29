import {compareStudyConflict} from "../features/rc42/studyConflict";
import {RC55LearningPortfolio} from "./RC55LearningPortfolio";
import {RC41HifzReview} from "./RC41HifzReview";
import {RC40HifzPractice} from "./RC40HifzPractice";
import {useEffect,useState} from "react";
import {checkpointKey,keepCheckpoint,resumeCheckpoint,discardCheckpoint} from "../features/rc39/studyCheckpoint";
import {reviewStudyChanges} from "../features/rc35/studyReview";
import {Link,useSearchParams} from "react-router-dom";
import {COURSES,COURSE_NAMES,COURSE_TASKS,MINUTES,blankStudy,readLegacy,writeExpected,draftExport,type CourseId,type StudyValue,type SavedRecord} from "../features/rc32/legacyRecords";
function loadCourse(id:CourseId):SavedRecord<StudyValue>{
 try{return readLegacy(window.localStorage,"zakaria_revision_session_v1_"+id,blankStudy)}
 catch{return {...readLegacy({getItem:()=>null},"zakaria_revision_session_v1_"+id,blankStudy),blocked:true,notice:"Browser storage unavailable. No data was changed."}}
}
function allCourses():Record<CourseId,SavedRecord<StudyValue>>{
 return Object.fromEntries(COURSES.map(id=>[id,loadCourse(id)])) as Record<CourseId,SavedRecord<StudyValue>>;
}
export function RC32NativeLearning(){
 const [params,setParams]=useSearchParams();
 const requested=params.get("course");
 const selected:CourseId=COURSES.find(id=>id===requested)??"hifz";
 const [records,setRecords]=useState(allCourses),[notice,setNotice]=useState("");
 const [checkpoints,setCheckpoints]=useState<Partial<Record<CourseId,string|null>>>({});
 useEffect(()=>{
  const read=()=>{try{setCheckpoints(Object.fromEntries(COURSES.map(id=>[id,window.localStorage.getItem(checkpointKey(id))])))}catch{setCheckpoints({})}};
  read();const onStorage=(e:StorageEvent)=>{if(e.key===null||COURSES.some(id=>e.key===checkpointKey(id)))read()};
  window.addEventListener("storage",onStorage);return()=>window.removeEventListener("storage",onStorage);
 },[]);
 const [comparison,setComparison]=useState<{course:CourseId;rows:ReturnType<typeof compareStudyConflict>}|null>(null);
 const current=records[selected],key="zakaria_revision_session_v1_"+selected;
 const safeChanges=(id:CourseId)=>{try{if((records[id].raw?.length??0)>1024)return [];return reviewStudyChanges(id,records[id].raw,records[id].value)}catch{return []}};
 const changes=safeChanges(selected);
 const checkpoint=checkpoints[selected];
 const dirty=COURSES.some(id=>safeChanges(id).length>0);
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[dirty]);
 useEffect(()=>{
  const changed=(e:StorageEvent)=>{
   if(e.key!==null&&!COURSES.some(id=>e.key==="zakaria_revision_session_v1_"+id))return;
   setRecords(prev=>{
    const updated={...prev};
    for(const id of COURSES){
     const k="zakaria_revision_session_v1_"+id;
     if(e.key!==null&&e.key!==k)continue;
     let latest:string|null;
     try{latest=localStorage.getItem(k)}catch{updated[id]={...prev[id],blocked:true,notice:"Saved course could not be read. Your draft was not overwritten."};continue;}
     if(latest!==prev[id].raw)updated[id]={...prev[id],blocked:true,notice:"Another tab changed this course. Your draft was not overwritten."};
    }
    return updated;
   });
  };
  window.addEventListener("storage",changed);return()=>window.removeEventListener("storage",changed);
 },[]);
 const change=(patch:Partial<StudyValue>)=>{
  setRecords(prev=>({...prev,[selected]:{...prev[selected],value:{...prev[selected].value,...patch}}}));
  setComparison(null);
  setNotice("Draft modified. Save explicitly to store your changes on this website.");
 };
 const save=()=>{
  if(current.blocked){setNotice(current.notice||"Saving blocked.");return;}
  try{
   const raw=writeExpected(window.localStorage,key,current.value,current.raw);
   setRecords(prev=>({...prev,[selected]:{...prev[selected],raw,blocked:false,notice:""}}));
   window.dispatchEvent(new Event("zakaria-personal-record-updated"));
   setComparison(null);
   setNotice("Saved on this browser origin. Original record shape retained; exact RC31 parity unverified.");
  }catch(e){setNotice(e instanceof Error?e.message:"Save blocked.");}
 };
 const reload=()=>{
  if(!window.confirm("Discard this unsaved draft and reload the saved record?"))return;
  setComparison(null);
  setRecords(prev=>({...prev,[selected]:loadCourse(selected)}));setNotice("Saved state reloaded; previous unsaved edits discarded.");
 };
 const exportDraft=()=>{
  const content=["Zakaria AI — personal study draft",COURSE_NAMES[selected],"Not a teacher assessment.",
   ...COURSE_TASKS[selected].map((task,i)=>(current.value.done[i]?"[x] ":"[ ] ")+task+" — "+current.value.mins[i]+" min")].join("\n");
  try{draftExport("zakaria-"+selected+"-draft.txt",content);setNotice("Local personal draft exported. No saved data was changed.");}
  catch(e){setNotice(e instanceof Error?e.message:"Export unavailable");}
 };
 return <section className="rc32-tool rc32-editor" aria-labelledby="rc32-learning-title">
  <p className="rc32-eyebrow">NATIVE REACT DEVELOPMENT · PRIVATE LOCAL DRAFT</p>
  <h1 id="rc32-learning-title">Learning Goals — revision sessions</h1>
  <p>Five existing RC31 course records. Nothing is uploaded or automatically synced, and ticking a task does not imply teacher approval.</p>
  <p><Link to="/my-progress">View read-only progress across your saved courses</Link></p>
  <nav className="rc32-course-tabs" aria-label="Select personal study course">{COURSES.map(id=>
   <button type="button" key={id} aria-pressed={selected===id} onClick={()=>{setParams({course:id},{replace:true});setNotice("");}}>{COURSE_NAMES[id]}</button>)}</nav>
  <h2>{COURSE_NAMES[selected]}</h2>
  {current.blocked&&<><p role="alert" className="rc32-warning">{current.notice||"Saved record cannot be read. Saving blocked."}</p><button type="button" onClick={()=>{try{const latest=window.localStorage.getItem(key);setComparison({course:selected,rows:compareStudyConflict(selected,current.raw,latest,current.value)});setNotice("Read-only comparison captured. No records changed.")}catch{setComparison(null);setNotice("Comparison unavailable: original or current saved record is unreadable. Export your draft if needed.")}}}>Compare saved record and draft</button></>}
  {comparison?.course===selected&&<section className="rc37-learning-card"><h3>Read-only conflict comparison</h3><p>Snapshot only; another tab may change its record again. No merge or overwrite is performed.</p><div className="rc42-conflict-grid">{comparison.rows.map(row=><article key={row.task}><h4>{row.task}</h4><p>Original baseline: {row.base.done?"checked":"unchecked"} · {row.base.minutes} min</p><p>Current saved: {row.current.done?"checked":"unchecked"} · {row.current.minutes} min {row.changedSaved?"(changed)":""}</p><p>Your draft: {row.local.done?"checked":"unchecked"} · {row.local.minutes} min {row.changedDraft?"(changed)":""}</p></article>)}</div><button type="button" onClick={()=>setComparison(null)}>Hide conflict comparison</button></section>}
  <fieldset disabled={current.blocked} className="rc32-check-grid">
   <legend>Personal checklist · 3 tasks</legend>
   {COURSE_TASKS[selected].map((task,i)=><div className="rc32-check-row" key={task}>
    <label><input type="checkbox" checked={current.value.done[i]} onChange={e=>change({done:current.value.done.map((v,j)=>j===i?e.target.checked:v)})}/>{task}</label>
    <label className="rc32-minutes">Planned minutes<select aria-label={"Planned minutes for "+task} value={current.value.mins[i]}
      onChange={e=>change({mins:current.value.mins.map((v,j)=>j===i?Number(e.target.value):v)})}>
      {MINUTES.map(n=><option key={n} value={n}>{n}</option>)}
    </select></label>
   </div>)}
  </fieldset>
  {changes.length>0&&<section aria-labelledby="rc35-study-changes"><h3 id="rc35-study-changes">Review changes before saving</h3><ul>{changes.map(row=><li key={row.task}>{row.task}: {row.beforeDone?"checked":"unchecked"} → {row.afterDone?"checked":"unchecked"}; {row.beforeMinutes} → {row.afterMinutes} min</li>)}</ul><p>These changes will replace the saved session only when you choose Save session.</p></section>}
  {dirty&&<p role="status">Unsaved edits in one or more courses. Save or export before leaving.</p>}
  <div className="rc32-editor-controls"><button type="button" onClick={save} disabled={current.blocked}>Save session</button>
   <button type="button" onClick={exportDraft}>Export draft</button>
   <button type="button" onClick={reload}>Reload saved</button>
   <button type="button" disabled={current.blocked} onClick={()=>{change(blankStudy());setNotice("Draft reset. Saved data remains unchanged until you save.")}}>Reset current draft</button></div>
  {selected==="hifz"&&<><RC40HifzPractice/><RC41HifzReview/></>}
  <RC55LearningPortfolio course={selected}/>
  <section className="rc37-learning-card"><h3>Interrupted study recovery</h3><p>Optional plaintext checkpoint on this browser. It is separate from saved progress and encrypted backups. Nothing is stored until you choose to keep it.</p>
   {checkpoint===undefined?<p>Checkpoint storage unavailable or not yet loaded.</p>:checkpoint===null?<button type="button" disabled={current.blocked||!changes.length} onClick={()=>{try{const raw=keepCheckpoint(window.localStorage,selected,current.raw,current.value);setCheckpoints(old=>({...old,[selected]:raw}));setNotice("Draft checkpoint kept. Saved session unchanged.")}catch(e){setNotice(e instanceof Error?e.message:"Checkpoint failed.")}}}>Keep interrupted draft</button>:<>
   <p>Saved checkpoint available for this course. It will not replace an unsaved draft.</p><button type="button" disabled={current.blocked||changes.length>0} onClick={()=>{try{if(window.localStorage.getItem(checkpointKey(selected))!==checkpoint||window.localStorage.getItem(key)!==current.raw)throw Error("Saved data changed; reload before resuming.");const value=resumeCheckpoint(checkpoint,selected,current.raw,changes.length>0);if(!window.confirm("Resume this checkpoint as an unsaved draft?"))return;change(value);setNotice("Checkpoint resumed. Save session explicitly; checkpoint retained until discarded.")}catch(e){setNotice(e instanceof Error?e.message:"Resume blocked.")}}}>Resume interrupted draft</button>
   <button type="button" onClick={()=>{if(!window.confirm("Discard only this interrupted draft checkpoint?"))return;try{discardCheckpoint(window.localStorage,selected,checkpoint);setCheckpoints(old=>({...old,[selected]:null}));setNotice("Checkpoint discarded; saved session unchanged.")}catch(e){setNotice(e instanceof Error?e.message:"Discard blocked.")}}}>Discard checkpoint</button></>}
  </section>
  <p role="status">{notice}</p>
  <p><Link to="/today">Today overview</Link> · <Link to="/activities">Dawah preparation</Link> · <Link to="/backup">Encrypted backups</Link></p>
 </section>;
}
