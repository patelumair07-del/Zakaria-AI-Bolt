
import {sessionStatus} from "../features/rc35/stagingSession";
import {useEffect,useState} from "react";
import {removePrayerRow,prayerPreferences} from "../features/rc42/prayerView";
import {Link} from "react-router-dom";
import {PRAYER_KEY,PRAYER_NAMES,blankPrayers,blankPrayerTimes,prayerIdentity,formatPrayerTime,type PrayerRow} from "../features/rc35/portablePrayers";
import {localDay} from "../features/rc35/salah-reminders";
import {readLegacy,writeExpected} from "../features/rc32/legacyRecords";
function load(){try{return readLegacy(window.localStorage,PRAYER_KEY,blankPrayers)}catch{return {value:blankPrayers(),raw:null,blocked:true,notice:"Prayer storage unavailable."}}}
export function RC35PortablePrayerEditor(){
 const [saved,setSaved]=useState(load),[draft,setDraft]=useState<PrayerRow>(()=>({mosque:"",date:localDay(new Date()),times:blankPrayerTimes()}));
 const [status,setStatus]=useState(""),[dirty,setDirty]=useState(false),[filter,setFilter]=useState(""),[limit,setLimit]=useState(50);
 useEffect(()=>{
  const update=(e:StorageEvent)=>{if(e.key===null||e.key===PRAYER_KEY)setSaved(old=>({...old,blocked:true,notice:"Prayer storage changed in another tab. Reload before saving; your draft is preserved."}))};
  const sameTab=()=>setSaved(old=>({...old,blocked:true,notice:"Saved timetable changed. Reload before saving; your draft is preserved."}));
  window.addEventListener("storage",update);window.addEventListener("zakaria-timetable-batch-updated",sameTab);return()=>{window.removeEventListener("storage",update);window.removeEventListener("zakaria-timetable-batch-updated",sameTab)};
 },[]);
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[dirty]);
 function edit(next:PrayerRow){setDraft(next);setDirty(true);setStatus("Unsaved personal timetable draft.")}
 function select(row:PrayerRow){if(dirty&&!window.confirm("Discard the current unsaved timetable draft?"))return;setDraft({...row,times:row.times.map(pair=>[...pair])});setDirty(false);setStatus("Saved row loaded.")}
 function persist(value:typeof saved.value,message:string){
  if(saved.blocked||sessionStatus()!=="signed-out")return false;
  try{
   const raw=writeExpected(window.localStorage,PRAYER_KEY,value,saved.raw);
   setSaved({value:JSON.parse(raw),raw,blocked:false,notice:""});setStatus(message);
   window.dispatchEvent(new Event("zakaria-personal-record-updated"));return true;
  }catch(e){setStatus(e instanceof Error?e.message:"Save blocked.");return false}
 }
 function deleteRow(row:PrayerRow){
  if(saved.blocked||dirty)return;
  if(!window.confirm("Delete only the saved personal timetable for "+row.mosque+" on "+row.date+"?"))return;
  try{if(persist(removePrayerRow(saved.value,prayerIdentity(row)),"Personal timetable row deleted. Other saved rows retained.")&&prayerIdentity(row)===prayerIdentity(draft)){setDraft({mosque:"",date:localDay(new Date()),times:blankPrayerTimes()})}}catch(e){setStatus(e instanceof Error?e.message:"Deletion blocked.")}
 }
 function setPreferences(format:"12"|"24",favorite:string){
  try{persist(prayerPreferences(saved.value,format,favorite),"Personal display preference saved. Prayer times unchanged.")}catch(e){setStatus(e instanceof Error?e.message:"Preference save blocked.")}
 }
 const names=[...new Set(saved.value.rows.map(row=>row.mosque))].sort((a,b)=>a.localeCompare(b,"en-GB"));
 const matching=saved.value.rows.filter(row=>(row.mosque+" "+row.date).toLowerCase().includes(filter.toLowerCase()));
 function save(){
  if(saved.blocked||sessionStatus()!=="signed-out")return;
  if(!draft.times.some(pair=>pair.some(Boolean))){setStatus("Enter at least one time.");return;}
  const rows=saved.value.rows.filter(row=>prayerIdentity(row)!==prayerIdentity(draft));
  if(rows.length!==saved.value.rows.length&&!window.confirm("Replace this personal mosque/date row?"))return;
  try{
   const value={...saved.value,rows:[...rows,draft]};
   const raw=writeExpected(window.localStorage,PRAYER_KEY,value,saved.raw);
   setSaved({value:JSON.parse(raw),raw,blocked:false,notice:""});setDirty(false);setStatus("Personal timetable saved locally. Not verified by the masjid.");
   window.dispatchEvent(new Event("zakaria-personal-record-updated"));
  }catch(e){setStatus(e instanceof Error?e.message:"Save blocked.")}
 }
 return <section className="rc32-editor" aria-labelledby="rc35-portable-prayers">
  <h2 id="rc35-portable-prayers">Personal dated prayer timetable</h2>
  <p>Recovered RC23 portable record format. Enter beginning and congregation times from a dated source. These are private user-entered values, not a live feed or official approval.</p>
  {saved.blocked&&<p role="alert">{saved.notice}</p>}
  <fieldset className="rc32-check-grid" disabled={saved.blocked}>
   <legend>Personal mosque and date</legend>
   <label>Mosque name <input value={draft.mosque} maxLength={80} onChange={e=>edit({...draft,mosque:e.target.value})}/></label>
   <label>UK service date <input type="date" value={draft.date} onChange={e=>edit({...draft,date:e.target.value})}/></label>
   {PRAYER_NAMES.map((name,i)=><div key={name} className="rc32-check-row">
     <label>{name} beginning <input type="time" value={draft.times[i][0]} onChange={e=>edit({...draft,times:draft.times.map((pair,j)=>j===i?[e.target.value,pair[1]]:pair)})}/></label>
     <label>{name} congregation <input type="time" value={draft.times[i][1]} onChange={e=>edit({...draft,times:draft.times.map((pair,j)=>j===i?[pair[0],e.target.value]:pair)})}/></label>
   </div>)}
   <button type="button" onClick={save}>Save personal timetable</button>
  </fieldset>
  <button type="button" onClick={()=>{if(!dirty||window.confirm("Discard unsaved changes and reload saved timetables?")){setSaved(load());setDraft({mosque:"",date:localDay(new Date()),times:blankPrayerTimes()});setDirty(false);setStatus("Reloaded saved timetables.")}}}>Reload saved timetables</button>
  <p role="status">{status}</p>
  <fieldset className="rc32-check-grid" disabled={saved.blocked||dirty}><legend>Saved display preferences</legend><label>Saved time format<select value={saved.value.format} onChange={e=>setPreferences(e.target.value as "12"|"24",saved.value.favorite)}><option value="24">24-hour</option><option value="12">12-hour</option></select></label><label>Favourite saved mosque<select value={saved.value.favorite} onChange={e=>setPreferences(saved.value.format,e.target.value)}><option value="">No favourite</option>{saved.value.favorite&&!names.includes(saved.value.favorite)&&<option value={saved.value.favorite}>{saved.value.favorite} (previously saved)</option>}{names.map(n=><option key={n}>{n}</option>)}</select></label><p>Save or reload an unsaved timetable draft before changing preferences or deleting rows.</p></fieldset>
  <h3>Saved personal timetables ({saved.value.rows.length})</h3>
  <label>Filter by mosque or date <input type="search" value={filter} onChange={e=>{setFilter(e.target.value);setLimit(50)}} maxLength={80}/></label>
  <ul>{matching.slice(0,limit).map(row=><li key={prayerIdentity(row)}><button type="button" onClick={()=>select(row)}>{row.mosque} · {row.date}</button><button type="button" disabled={saved.blocked||dirty} onClick={()=>deleteRow(row)} aria-label={"Delete personal timetable "+row.mosque+" "+row.date}>Delete row</button><details><summary>Show personal times</summary><dl>{PRAYER_NAMES.map((name,i)=><div key={name}><dt>{name}</dt><dd>Beginning {formatPrayerTime(row.times[i][0],saved.value.format)} · congregation {formatPrayerTime(row.times[i][1],saved.value.format)}</dd></div>)}</dl></details></li>)}</ul>
  <p>Showing {Math.min(limit,matching.length)} of {matching.length} matching rows.</p>{matching.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+50)}>Show 50 more rows</button>}
  <Link to="/backup">Encrypt and back up saved timetable records</Link>
 </section>
}
