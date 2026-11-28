import {useEffect,useState} from "react";
import {DAWAH_CONVERSATION_KEY,emptyDawahConversation,parseDawahConversation,dawahConversationChanged,saveDawahConversation,dawahConversationExport,type DawahConversation} from "../features/rc98/dawahConversation.mjs";
import {draftExport} from "../features/rc32/legacyRecords";

function loadPlan():{value:DawahConversation;raw:string|null;blocked:boolean;notice:string}{
 try{const raw=window.localStorage.getItem(DAWAH_CONVERSATION_KEY);return {value:parseDawahConversation(raw),raw,blocked:false,notice:""}}
 catch(e){return {value:emptyDawahConversation(),raw:null,blocked:true,notice:e instanceof Error?e.message:"Browser storage unavailable. Existing preparation was not changed."}}
}
const FIELDS=[
 {key:"context",label:"Context (no names or identifying details)",hint:"What kind of conversation are you preparing for? Keep it general.",max:300},
 {key:"topic",label:"Topic to discuss",hint:"A short topic or theme.",max:160},
 {key:"source",label:"Source to verify",hint:"Record a book, chapter, reference or trusted teacher to check. A reference entered here is not independently authenticated.",max:500},
 {key:"questions",label:"Questions to ask or clarify",hint:"Open questions; include anything you need to ask a qualified scholar.",max:1200},
 {key:"nextStep",label:"Possible next step",hint:"A voluntary, practical next step. No commitment is assumed.",max:500},
 {key:"reflection",label:"Private reflection / follow-up",hint:"What would you like to reflect on afterwards? Avoid recording another person's private details.",max:800}
] as const;
const BOUNDARIES=["Ask permission before starting or continuing","Respect a refusal, discomfort or request to stop","Refer specialist religious questions to a qualified scholar"];
export function RC98DawahConversationPlanner(){
 const [record,setRecord]=useState(loadPlan),[status,setStatus]=useState("");
 const dirty=(()=>{try{return dawahConversationChanged(record.value,record.raw)}catch{return false}})();
 useEffect(()=>{
  const onStorage=(event:StorageEvent)=>{if(event.key!==DAWAH_CONVERSATION_KEY&&event.key!==null)return;setRecord(old=>({...old,blocked:true,notice:"Another tab changed this preparation. Your current draft is preserved; reload before saving."}))};
  window.addEventListener("storage",onStorage);return()=>window.removeEventListener("storage",onStorage);
 },[]);
 useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=""};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[dirty]);
 const change=(patch:Partial<DawahConversation>)=>{setRecord(old=>({...old,value:{...old.value,...patch}}));setStatus("Unsaved private draft. Save explicitly to keep it on this browser.")};
 const save=()=>{
  if(record.blocked){setStatus(record.notice||"Saving blocked.");return}
  try{const raw=saveDawahConversation(window.localStorage,record.value,record.raw);setRecord(old=>({...old,raw,blocked:false,notice:""}));setStatus("Private preparation saved on this browser only. Nothing was uploaded.");}
  catch(error){setStatus(error instanceof Error?error.message:"Save blocked.");}
 };
 const reload=()=>{if(!window.confirm("Discard the unsaved preparation draft and reload the saved version?"))return;setRecord(loadPlan());setStatus("Saved preparation reloaded.");};
 const exportPlan=()=>{if(!window.confirm("Export this private preparation as an unencrypted text file? Anyone with the file can read it."))return;try{draftExport("zakaria-private-dawah-conversation.txt",dawahConversationExport(record.value));setStatus("Unencrypted private text export created locally. It was not uploaded.");}catch(e){setStatus(e instanceof Error?e.message:"Export unavailable.");}};
 return <section className="rc37-learning-card rc98-dawah-plan" aria-labelledby="rc98-dawah-plan-title">
  <p className="rc32-eyebrow">NEW · PRIVATE PREPARATION WORKSPACE</p><h2 id="rc98-dawah-plan-title">Conversation &amp; follow-up planner</h2>
  <p>Prepare respectfully for a Dawah conversation, a community visit or personal Tabligh-related discussion. This is a private planning aid, not a script, religious ruling, official Gasht/Khurooj itinerary or organiser-approved programme.</p>
  <p className="rc32-warning">Do not enter names, contact details, addresses, health information or private details about other people. Do not record conversations. Verify religious material with reliable sources and ask a qualified scholar when needed.</p>
  {record.blocked&&<p role="alert">{record.notice}</p>}
  <fieldset disabled={record.blocked}><legend>Personal preparation notes</legend>
   {FIELDS.map(field=><label className="rc32-vertical-label" key={field.key}>{field.label}<small>{field.hint}</small><textarea rows={field.key==="questions"||field.key==="reflection"?4:2} maxLength={field.max} value={record.value[field.key]} onChange={e=>change({[field.key]:e.target.value} as Partial<DawahConversation>)}/><small>{record.value[field.key].length}/{field.max}</small></label>)}
   <fieldset className="rc32-check-grid"><legend>Respectful boundaries</legend>{BOUNDARIES.map((label,index)=><label key={label}><input type="checkbox" checked={record.value.boundaries[index]} onChange={e=>change({boundaries:record.value.boundaries.map((v,i)=>i===index?e.target.checked:v) as DawahConversation["boundaries"]})}/>{label}</label>)}</fieldset>
  </fieldset>
  <div className="rc32-editor-controls"><button type="button" onClick={save} disabled={record.blocked}>Save private plan</button><button type="button" onClick={exportPlan}>Export text draft</button><button type="button" onClick={reload}>Reload saved</button><button type="button" onClick={()=>{if(window.confirm("Clear only this private preparation plan?")){setRecord({value:emptyDawahConversation(),raw:record.raw,blocked:record.blocked,notice:record.notice});setStatus("Draft cleared. Saved data remains unchanged until you save.")}}} disabled={record.blocked}>Clear draft</button></div>
  {dirty&&<p role="status">Unsaved changes. Export or save before leaving.</p>}
  <p role="status">{status}</p>
 </section>;
}
