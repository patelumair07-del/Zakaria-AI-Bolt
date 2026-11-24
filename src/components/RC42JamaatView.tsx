
import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {PRAYER_KEY,type PrayerRecord} from "../features/rc35/portablePrayers";
import {localUKDate,readPersonalPrayers,datedRows,prayerView} from "../features/rc42/prayerView";
function load():{record:PrayerRecord|null;warning:string}{
 try{return {record:readPersonalPrayers(window.localStorage.getItem(PRAYER_KEY)),warning:""}}catch{return {record:null,warning:"Saved personal timetable unavailable or unreadable. No records changed."}}
}
export function RC42JamaatView(){
 const [saved,setSaved]=useState(load),[date,setDate]=useState(()=>localUKDate(new Date())),[mosque,setMosque]=useState(()=>saved.record?.rows.some(r=>r.mosque.toLowerCase()===saved.record?.favorite.toLowerCase())?(saved.record?.favorite.toLowerCase()??""):""),[format,setFormat]=useState<"12"|"24">(saved.record?.format??"24");
 useEffect(()=>{const refresh=()=>setSaved(load());const storage=(e:StorageEvent)=>{if(e.key===null||e.key===PRAYER_KEY)refresh()};window.addEventListener("storage",storage);window.addEventListener("zakaria-personal-record-updated",refresh);return()=>{window.removeEventListener("storage",storage);window.removeEventListener("zakaria-personal-record-updated",refresh)}},[]);
 useEffect(()=>{if(mosque&&!saved.record?.rows.some(r=>r.mosque.toLowerCase()===mosque.toLowerCase()))setMosque("")},[saved.record,mosque]);
 const names=[...new Map((saved.record?.rows??[]).map(r=>[r.mosque.toLowerCase(),r.mosque])).values()].sort((a,b)=>a.localeCompare(b,"en-GB"));
 let rows:ReturnType<typeof datedRows>=[];let dateError=false;try{if(saved.record)rows=datedRows(saved.record,date,mosque)}catch{dateError=true}
 return <section className="rc37-learning-card"><h2>Saved personal congregation timetable</h2><p>Personal entries only. No live verification, calculation or official schedule. An empty cell means no value was entered; it is not an estimate.</p>
 {saved.warning&&<p role="alert">{saved.warning}</p>}
 <fieldset className="rc32-check-grid"><legend>View a specific saved date</legend><label>View UK service date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Saved mosque filter<select value={mosque} onChange={e=>setMosque(e.target.value)}><option value="">All saved mosques</option>{names.map(n=><option key={n.toLowerCase()} value={n.toLowerCase()}>{n}</option>)}</select></label><label>Display time format<select value={format} onChange={e=>setFormat(e.target.value as "12"|"24")}><option value="24">24-hour</option><option value="12">12-hour</option></select></label><button type="button" onClick={()=>setSaved(load())}>Refresh saved timetable</button></fieldset>
 <p role="status">{dateError?"Choose a valid service date.":saved.record?rows.length+" saved personal timetable entries for this date.":"No readable timetable."}</p>
 {rows.map(r=><article className="rc42-prayer-row" key={r.mosque.toLowerCase()+r.date}><h3>{r.mosque}</h3><p>{r.date} · user-entered, not authorised</p><table><caption>Personal prayer times</caption><thead><tr><th scope="col">Prayer</th><th scope="col">Beginning</th><th scope="col">Congregation</th></tr></thead><tbody>{prayerView(r,format).map(p=><tr key={p.name}><th scope="row">{p.name}</th><td>{p.beginning}</td><td>{p.congregation}</td></tr>)}</tbody></table></article>)}
 <p><Link to="/salah">Add or edit a dated personal timetable</Link></p></section>
}
