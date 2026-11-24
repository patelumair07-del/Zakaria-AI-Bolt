
import {useEffect,useState,useSyncExternalStore} from "react";
import {sessionStatus,subscribeSession} from "../features/rc35/stagingSession";
import {readInventory,privacyDiagnostic} from "../features/rc42/dataInventory";
import {draftExport} from "../features/rc32/legacyRecords";
export function RC42PrivacyInventory(){
 const session=useSyncExternalStore(subscribeSession,sessionStatus,()=>"signed-out" as const);
 const [rows,setRows]=useState<ReturnType<typeof readInventory>|null>(null),[status,setStatus]=useState("");
 useEffect(()=>{setRows(null)},[session]);
 return <details className="rc37-learning-card"><summary>Local storage and privacy review</summary><p>See which known record types exist on this browser. This is a presence check, not schema validation or a complete inventory of all website data. No values are displayed, transmitted or changed.</p>
 {session!=="signed-out"?<p>Guest inventory is hidden during an account session.</p>:<><button type="button" onClick={()=>{try{setRows(readInventory(window.localStorage))}catch{setRows(readInventory({getItem:()=>{throw Error("Unavailable")}}))}}}>Inspect local record types</button>
 {rows&&<><ul>{rows.map(row=><li key={row.label}><strong>{row.label}</strong> — {row.presence}; {row.vault?"eligible for encrypted backup":"outside original encrypted backup"}</li>)}</ul><button type="button" onClick={()=>setRows(null)}>Hide local inventory</button></>}</>}
 <p>The diagnostic checklist below is static and deliberately excludes personal storage state and device identifiers.</p><button type="button" onClick={()=>{try{draftExport("zakaria-privacy-accessibility-checklist.txt",privacyDiagnostic());setStatus("Static checklist exported. No personal records included.")}catch{setStatus("Export unavailable.")}}}>Export privacy review checklist</button><p role="status">{status}</p></details>
}
