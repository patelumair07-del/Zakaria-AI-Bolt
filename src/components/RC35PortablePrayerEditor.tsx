
import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {PRAYER_KEY,PRAYER_NAMES,blankPrayers,blankPrayerTimes,prayerIdentity,formatPrayerTime,type PrayerRow} from "../features/rc35/portablePrayers";
import {localDay} from "../features/rc35/salah-reminders";
import {readLegacy,writeExpected} from "../features/rc32/legacyRecords";
function load(){try{return readLegacy(window.localStorage,PRAYER_KEY,blankPrayers)}catch{return {value:blankPrayers(),raw:null,blocked:true,notice:"Prayer storage unavailable."}}}
export function RC35PortablePrayerEditor(){
 const [saved,setSaved]=useState(load),[draft,setDraft]=useState<PrayerRow>(()=>({mosque:"",date:localDay(new Date()),times:blankPrayerTimes()}));
 const [status,setStatus]=useState(""),[dirty,setDirty]=useState(false),[filter,setFilter]=useState("");
 useEffect(()=>{
  const update=(e:StorageEvent)=>{if(e.key===null||e.key===PRAYER_KEY)setSaved(old=>({...old,blocked:true,notice:"Prayer storage changed in another tab. Reload before saving; your draft is preserved."}))};
  window.addEventListener("storage",update);return()=>window.removeEventListener("storage",update);
 },[]);
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[dirty]);
 function edit(next:PrayerRow){setDraft(next);setDirty(true);setStatus("Unsaved personal timetable draft.")}
 function select(row:PrayerRow){if(dirty&&!window.confirm("Discard the current unsaved timetable draft?"))return;setDraft({...row,times:row.times.map(pair=>[...pair])});setDirty(false);setStatus("Saved row loaded.")}
 function save(){
  if(saved.blocked)return;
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
  <h3>Saved personal timetables ({saved.value.rows.length})</h3>
  <label>Filter by mosque or date <input type="search" value={filter} onChange={e=>setFilter(e.target.value)} maxLength={80}/></label>
  <ul>{saved.value.rows.filter(row=>(row.mosque+" "+row.date).toLowerCase().includes(filter.toLowerCase())).slice(0,50).map(row=><li key={prayerIdentity(row)}><button type="button" onClick={()=>select(row)}>{row.mosque} · {row.date}</button><details><summary>Show personal times</summary><dl>{PRAYER_NAMES.map((name,i)=><div key={name}><dt>{name}</dt><dd>Beginning {formatPrayerTime(row.times[i][0],saved.value.format)} · congregation {formatPrayerTime(row.times[i][1],saved.value.format)}</dd></div>)}</dl></details></li>)}</ul>
  {saved.value.rows.length>50&&<p>Showing up to 50 matching rows; filter by mosque or date to find more.</p>}
  <Link to="/backup">Encrypt and back up saved timetable records</Link>
 </section>
}
