import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {Link} from "react-router-dom";
import {sessionStatus,subscribeSession,stagingTimetableEnabled,readStagingTimetable} from "../features/rc35/stagingSession";
import {isCurrentSnapshot,reviewHandoff,type Snapshot} from "../features/rc63/timetableReview.mjs";
const LABELS:Record<string,string>={fajr:"Fajr",zuhr:"Dhuhr",asr:"Asr",maghrib:"Maghrib",isha:"Isha"};
export function RC63TimetableReview(){
 const status=useSyncExternalStore(subscribeSession,sessionStatus,()=>"signed-out" as const);
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[handoff,setHandoff]=useState("");
 const running=useRef<AbortController|null>(null);
 function clear(){running.current?.abort();running.current=null;setBusy(false);setSnapshot(null);setHandoff("")}
 useEffect(()=>{const off=subscribeSession(()=>{clear();setNotice("Account changed; timetable evidence cleared.")});return()=>{off();running.current?.abort();running.current=null}},[]);
 useEffect(()=>{if(!snapshot)return;const check=()=>{if(!isCurrentSnapshot(snapshot,Date.now())){setSnapshot(null);setHandoff("");setNotice("Evidence expired. Retrieve a fresh snapshot; no times supplied.")}};check();const timer=window.setInterval(check,1000);window.addEventListener("focus",check);document.addEventListener("visibilitychange",check);return()=>{window.clearInterval(timer);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",check)}},[snapshot]);
 if(!stagingTimetableEnabled())return null;
 async function retrieve(){
  if(running.current||sessionStatus()!=="signed-in")return;
  const controller=new AbortController();running.current=controller;setSnapshot(null);setHandoff("");setNotice("");setBusy(true);
  try{const result=await readStagingTimetable(controller.signal);if(running.current===controller&&!controller.signal.aborted&&sessionStatus()==="signed-in"){setSnapshot(result);setNotice("Unapproved evidence retrieved for review only.")}}
  catch(e){if(running.current===controller)setNotice(e instanceof Error?e.message:"Staging source unavailable. No times supplied.")}
  finally{if(running.current===controller){running.current=null;setBusy(false)}}
 }
 return <details className="rc37-learning-card rc63-timetable-review"><summary>Staging timetable evidence review</summary><h2>Congregation source verification</h2><p>Independent staging review only. This is not an official timetable. Beginning times and Jumu’ah are not supplied. No prayer reminders, automatic import or publishing are connected. Confirm times with the masjid.</p>
 {status!=="signed-in"?<p><Link to="/account">Sign in to the disposable staging account</Link> to review the source.</p>:<><button type="button" disabled={busy} onClick={()=>void retrieve()}>Retrieve staging timetable evidence</button><button type="button" onClick={()=>{clear();setNotice("Temporary evidence cleared.")}}>Clear timetable evidence</button>
 {snapshot&&isCurrentSnapshot(snapshot,Date.now())&&<section><h3>Unapproved source snapshot — {snapshot.serviceDate}</h3><p>Retrieved {snapshot.fetchedAt} (UTC). Review window: two minutes from retrieval.</p><a href={snapshot.sourceUrl} target="_blank" rel="noopener noreferrer">Check original public website</a><table><caption>Staging evidence: congregation only</caption><thead><tr><th scope="col">Prayer</th><th scope="col">Source congregation time (UK)</th></tr></thead><tbody>{snapshot.rows.map(row=><tr key={row.name}><th scope="row">{LABELS[row.name]}</th><td>{row.time}</td></tr>)}</tbody></table><button type="button" onClick={()=>{try{setHandoff(reviewHandoff(snapshot,Date.now()))}catch{clear();setNotice("Evidence expired.")}}}>Prepare unapproved review handoff</button>{handoff&&<label>Review handoff — copy for authorised review<textarea readOnly rows={8} value={handoff}/></label>}</section>}</>}
 <p role="status">{notice}</p></details>
}
