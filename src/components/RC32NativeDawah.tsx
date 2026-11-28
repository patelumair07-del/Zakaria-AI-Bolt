import {RC42DawahDrafts} from "./RC42DawahDrafts";
import {RC98DawahConversationPlanner} from "./RC98DawahConversationPlanner";
import {useEffect,useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {AREAS,DAWAH_TASKS,blankDawah,canonicalRecord,readLegacy,writeExpected,draftExport,type DawahId,type DawahValue,type SavedRecord} from "../features/rc32/legacyRecords";
const KEY="zakaria_dawah_prep_v1";
function fromStorage():SavedRecord<DawahValue>{
 try{return readLegacy(window.localStorage,KEY,blankDawah)}
 catch{return {...readLegacy({getItem:()=>null},KEY,blankDawah),blocked:true,notice:"Browser storage unavailable."}}
}
export function RC32NativeDawah(){
 const [params,setParams]=useSearchParams();
 const area:DawahId=AREAS.find(id=>id===params.get("area"))??"qualities";
 const [record,setRecord]=useState(fromStorage),[notice,setNotice]=useState("");
 useEffect(()=>{
  const changed=(e:StorageEvent)=>{
   if(e.key!==KEY&&e.key!==null)return;
   setRecord(prev=>{
    try{return localStorage.getItem(KEY)!==prev.raw?
      {...prev,blocked:true,notice:"Another tab changed your saved checklist. Your draft is preserved."}:prev}
    catch{return {...prev,blocked:true,notice:"Saved checklist could not be read."}}
   });
  };
  window.addEventListener("storage",changed);return()=>window.removeEventListener("storage",changed);
 },[]);
 const dirty=(()=>{try{return canonicalRecord(KEY,record.value)!==(record.raw===null?canonicalRecord(KEY,blankDawah()):canonicalRecord(KEY,JSON.parse(record.raw)))}catch{return false}})();
 useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=""};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[dirty]);
 const setCheck=(i:number,value:boolean)=>{
  setRecord(prev=>({...prev,value:{version:1,areas:{...prev.value.areas,[area]:prev.value.areas[area].map((v,j)=>i===j?value:v)}}}));
  setNotice("Draft modified. Save explicitly to keep your progress.");
 };
 const save=()=>{
  if(record.blocked){setNotice(record.notice);return;}
  try{
   const raw=writeExpected(window.localStorage,KEY,record.value,record.raw);
   setRecord(prev=>({...prev,raw,blocked:false,notice:""}));
   window.dispatchEvent(new Event("zakaria-personal-record-updated"));
   setNotice("Personal Dawah checklist saved in recovered original format; RC31 parity unverified.");
  }catch(e){setNotice(e instanceof Error?e.message:"Saving blocked.");}
 };
 const reload=()=>{
  if(!window.confirm("Discard unsaved preparation edits and reload saved data?"))return;
  setRecord(fromStorage());setNotice("Saved checklist reloaded.");
 };
 const exportDraft=()=>{
  const text=["Zakaria AI — private Dawah preparation","Voluntary personal planning, not a religious assessment.",
   ...AREAS.flatMap(key=>[DAWAH_TASKS[key].label,...DAWAH_TASKS[key].tasks.map((task,i)=>(record.value.areas[key][i]?"[x] ":"[ ] ")+task)])].join("\n");
  try{draftExport("zakaria-dawah-draft.txt",text);setNotice("Draft exported locally. Nothing was uploaded.");}
  catch(e){setNotice(e instanceof Error?e.message:"Export unavailable.");}
 };
 const completed=AREAS.flatMap(key=>record.value.areas[key]).filter(Boolean).length;
 return <section className="rc32-tool rc32-editor" aria-labelledby="rc32-dawah-title">
  <p className="rc32-eyebrow">NATIVE REACT DEVELOPMENT · LOCAL PREPARATION</p>
  <h1 id="rc32-dawah-title">Dawah &amp; Tabligh preparation</h1>
  <p>Six optional preparation topics, 18 private checklist items. Confirm any real meeting or travel arrangements with the organiser.</p>
  <p role="note" className="rc32-warning">No authorised local Tabligh schedule is configured. Meeting dates, times and travel arrangements are unverified; confirm directly with your organiser.</p>
  <p><strong>{completed}/18</strong> personal checkmarks — not a measure of faith.</p>
  <details><summary>Review all six preparation categories</summary><ul>{AREAS.map(id=><li key={id}><strong>{DAWAH_TASKS[id].label}</strong> · {record.value.areas[id].filter(Boolean).length}/3 self-checked <button type="button" onClick={()=>setParams({area:id},{replace:true})}>Open {DAWAH_TASKS[id].label}</button></li>)}</ul></details>
  <nav className="rc32-course-tabs" aria-label="Choose preparation area">{AREAS.map(id=>
   <button key={id} type="button" aria-pressed={area===id} onClick={()=>{setParams({area:id},{replace:true});setNotice("");}}>{DAWAH_TASKS[id].label}</button>)}</nav>
  {record.blocked&&<p role="alert" className="rc32-warning">{record.notice}</p>}
  <fieldset className="rc32-check-grid" disabled={record.blocked}>
   <legend>{DAWAH_TASKS[area].label} · 3 steps</legend>
   {DAWAH_TASKS[area].tasks.map((task,i)=><label key={task} className="rc32-dawah-check">
    <input type="checkbox" checked={record.value.areas[area][i]} onChange={e=>setCheck(i,e.target.checked)}/>{task}
   </label>)}
  </fieldset>
  <div className="rc32-editor-controls"><button type="button" onClick={save} disabled={record.blocked}>Save preparation</button>
   <button type="button" onClick={exportDraft}>Export draft</button>
   <button type="button" onClick={reload}>Reload saved</button>
   <button type="button" disabled={record.blocked} onClick={()=>{setRecord(prev=>({...prev,value:{...prev.value,areas:{...prev.value.areas,[area]:[false,false,false]}}}));setNotice("Current preparation draft reset. Saved record unchanged until you save.")}}>Reset current area draft</button></div>
  <RC42DawahDrafts key={area} area={area}/>
  <RC98DawahConversationPlanner/>
  {dirty&&<p role="status">Unsaved original preparation changes. Save or export before leaving.</p>}
  <p role="status">{notice}</p><p><Link to="/learning-goals">Study sessions</Link> · <Link to="/today">Today overview</Link> · <Link to="/backup">Encrypted backups</Link></p>
 </section>;
}
