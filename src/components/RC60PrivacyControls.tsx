import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {Link} from "react-router-dom";
import {LOCAL_RECORDS} from "../features/rc42/dataInventory";
import {sessionStatus,subscribeSession} from "../features/rc35/stagingSession";
import {prepareLocalRemoval,type RemovalTicket} from "../features/rc60/localRemoval.mjs";
const records=LOCAL_RECORDS.filter(r=>r.group!=="Navigation and appearance");
export function RC60PrivacyControls(){
 const session=useSyncExternalStore(subscribeSession,sessionStatus,()=>"signed-out" as const);
 const [key,setKey]=useState(""),[phrase,setPhrase]=useState(""),[ack,setAck]=useState(false),[notice,setNotice]=useState(""),[preview,setPreview]=useState<{label:string;vault:boolean}|null>(null);
 const ticket=useRef<RemovalTicket|null>(null);
 function clear(){ticket.current?.cancel();ticket.current=null;setPreview(null);setPhrase("");setAck(false)}
 useEffect(()=>{const off=subscribeSession(()=>{clear();setKey("");setNotice("Account session changed. Removal preview cleared.")});const changed=(e:StorageEvent)=>{if(ticket.current&&(e.key===null||e.key===ticket.current.key)){clear();setNotice("Record changed in another tab. Inspect it again.")}};window.addEventListener("storage",changed);return()=>{off();window.removeEventListener("storage",changed);ticket.current?.cancel();ticket.current=null}},[]);
 function inspect(){clear();setNotice("");try{const next=prepareLocalRemoval(window.localStorage,records,key,()=>sessionStatus()==="signed-out");ticket.current=next;setPreview({label:next.label,vault:next.vault});setNotice("Removal preview prepared. No data changed.")}catch(e){setNotice(e instanceof Error?e.message:"Inspection unavailable.")}}
 function remove(){const current=ticket.current;if(!current)return;try{const result=current.commit(phrase,ack);clear();setNotice(result.status==="removed"?"Selected local record was absent on immediate read-back. Other records were not targeted.":"Removal could not be verified. Check local storage before retrying.");window.dispatchEvent(new Event("zakaria-personal-record-updated"))}catch(e){clear();setNotice(e instanceof Error?e.message:"Removal blocked.")}}
 return <details className="rc37-learning-card rc60-privacy-controls" onToggle={e=>{if(!e.currentTarget.open)clear()}}><summary><strong>Guest data removal controls</strong></summary>
 <p>Local records are shared by this browser origin, not by account. Close other Zakaria tabs first. Removal is permanent for the selected local key and may be recreated by another open tab. No server, exported file, browser history or unknown key is removed.</p>
 <p>Before removing study records, <Link to="/backup">prepare an encrypted backup</Link> where supported. Some personal records are outside the original vault; keep a separate copy if needed. No automatic backup or recovery is performed here.</p>
 {session!=="signed-out"?<p>Sign out before managing guest records.</p>:<>
 <label>Local record to remove<select value={key} onChange={e=>{clear();setKey(e.target.value);setNotice("")}}><option value="">Choose one record</option>{records.map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select></label>
 <button type="button" disabled={!key} onClick={inspect}>Inspect selected local record</button>
 {preview&&<section aria-label="Local removal confirmation"><h3>{preview.label}</h3><p>{preview.vault?"Eligible for original encrypted backup (prayer records require opt-in).":"Not covered by original encrypted backup."} No content is displayed.</p>
 <label><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I understand this removes one local record and no automatic backup will be made.</label>
 <label>Type REMOVE to confirm<input value={phrase} maxLength={6} autoComplete="off" onChange={e=>setPhrase(e.target.value)}/></label>
 <button type="button" disabled={!ack||phrase!=="REMOVE"} onClick={remove}>Remove selected local record</button><button type="button" onClick={()=>{clear();setNotice("Removal cancelled.")}}>Cancel removal</button></section>}</>}
 <p role="status">{notice}</p><p>For broader removal, use your browser's site-data controls. This is not an account deletion service or a guarantee of complete erasure.</p></details>
}
