import {useEffect,useRef,useState} from "react";
import {SALAH_NAMES,dueSalah,freshSalahDraft,localDay,validSetupCount,validTime,type SalahName,type SalahDraft} from "../features/rc35/salah-reminders";
/** Session-only prayer start setup. No automatic timetable, push, location or persistence. */
export function ManualSalahReminders(){
 const [draft,setDraft]=useState<SalahDraft>(freshSalahDraft);
 const [day,setDay]=useState(()=>localDay(new Date()));
 const [alertsEnabled,setAlertsEnabled]=useState(false);
 const [status,setStatus]=useState("No reminders are enabled. Your times stay in this open page only.");
 const lastSent=useRef(new Set<string>());
 const count=validSetupCount(draft);
 useEffect(()=>{
  const tick=()=>{
   const now=new Date(),today=localDay(now);
   if(today!==day){setDay(today);setDraft(freshSalahDraft());setAlertsEnabled(false);lastSent.current.clear();setStatus("A new day began. Confirm today's current prayer start times again.");return}
   if(!alertsEnabled)return;
   for(const prayer of dueSalah(draft,now)){
    const key=`${today}:${prayer}:${draft[prayer].time}`;
    if(lastSent.current.has(key))continue;
    lastSent.current.add(key);
    setStatus(`${prayer} start-time reminder — based on the time you confirmed for today, not a live mosque feed.`);
    if(typeof Notification!=="undefined"&&Notification.permission==="granted"){
     try{new Notification("Zakaria AI — Salah reminder",{body:`${prayer}: your manually confirmed start time is now.`,tag:key})}catch{/* keep in-page notice */}
    }
   }
  };
  if(alertsEnabled)tick();
  const timer=window.setInterval(tick,20_000);
  return()=>window.clearInterval(timer);
 },[draft,day,alertsEnabled]);
 const setTime=(name:SalahName,time:string)=>{setDraft(old=>({...old,[name]:{time,confirmed:false}}));setAlertsEnabled(false);setStatus("A time changed. Confirm the current timetable and re-enable reminders if wanted.")};
 const confirm=(name:SalahName,checked:boolean)=>{setDraft(old=>({...old,[name]:{...old[name],confirmed:checked&&validTime(old[name].time)}}));setAlertsEnabled(false);setStatus("Confirmation changed. Re-enable reminders if wanted.");};
 const allowBrowserAlerts=async()=>{
  if(typeof Notification==="undefined"||!window.isSecureContext){setStatus("Browser pop-up notifications are unavailable here. In-page reminders can still work while the website stays open.");return}
  try{const result=await Notification.requestPermission();setStatus(result==="granted"?"Browser alerts permitted. Still only active while this website is open.":"Browser alerts not permitted. In-page reminders remain available.")}catch{setStatus("Browser alerts are unavailable. In-page reminders remain available.")}
 };
 return <section className="rc32-editor" aria-labelledby="v154-salah-heading">
  <p className="rc32-eyebrow">OPTIONAL DAILY COMPANION</p>
  <h2 id="v154-salah-heading">Manually confirmed Salah beginning-time reminders</h2>
  <p>Check <a href="https://www.zakariamasjid.org.uk/salaat-timetable" target="_blank" rel="noopener noreferrer">the official dated timetable</a>, enter today's <strong>beginning times</strong> (not jamaat times), then confirm each one (Europe/London). Nothing is fetched, guessed, uploaded or saved to your account.</p>
  <div className="v154-salah-progress"><strong>Today's timetable setup</strong><span>{count}/5 confirmed</span></div>
  <div role="progressbar" aria-label="Confirmed Salah beginning times" aria-valuemin={0} aria-valuemax={5} aria-valuenow={count} className="v154-salah-progress-track"><div style={{width:`${count*20}%`}}/></div>
  <div className="rc32-check-grid">{SALAH_NAMES.map(name=><div className="rc32-check-row" key={name}>
   <label htmlFor={`v154-time-${name}`}>{name}</label><input type="time" id={`v154-time-${name}`} value={draft[name].time} onChange={e=>setTime(name,e.target.value)}/>
   <label className="v154-confirm"><input type="checkbox" disabled={!validTime(draft[name].time)} checked={draft[name].confirmed} onChange={e=>confirm(name,e.target.checked)}/> Confirmed today</label>
  </div>)}</div>
  <div className="rc32-editor-controls"><label><input type="checkbox" checked={alertsEnabled} disabled={count===0} onChange={e=>{setAlertsEnabled(e.target.checked);setStatus(e.target.checked?"In-page reminders on while this website remains open.":"Reminders switched off.")}}/> Enable this page's reminders</label>
   <button type="button" onClick={()=>void allowBrowserAlerts()}>Allow optional browser alerts</button>
   <button type="button" onClick={()=>{setDraft(freshSalahDraft());setAlertsEnabled(false);lastSent.current.clear();setStatus("Today's times and reminder settings cleared.")}}>Clear today's times</button>
  </div>
  <p role="status" aria-live="polite">{status}</p>
  <p className="v154-salah-limit">Session-only: closing or refreshing this webpage forgets the entered times. Reminders only run while the webpage is open. They are <strong>not</strong> guaranteed background push, verified mosque announcements, or a substitute for the official timetable.</p>
 </section>;
}
