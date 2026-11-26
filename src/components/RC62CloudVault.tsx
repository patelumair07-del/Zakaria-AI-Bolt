import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {sessionStatus,subscribeSession,stagingVaultEnabled,readStagingVault,createStagingVault} from "../features/rc35/stagingSession";
import {collectBackupEntries,encryptLocalBackup,decryptLocalBackup,previewMissing,restoreOnlyMissing,type PreviewRow,type EncryptedEnvelope} from "../features/rc32/vaultBackup";
import {LEGACY_KEYS} from "../features/rc32/legacyRecords";
import type {CloudRow} from "../features/rc62/cloudVault.mjs";
export function RC62CloudVault(){
 const status=useSyncExternalStore(subscribeSession,sessionStatus,()=>"signed-out" as const);
 const [pass,setPass]=useState(""),[repeat,setRepeat]=useState(""),[unlock,setUnlock]=useState(""),[row,setRow]=useState<CloudRow|null>(null),[checked,setChecked]=useState(false),[preview,setPreview]=useState<PreviewRow[]|null>(null),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const running=useRef<AbortController|null>(null),epoch=useRef(0);
 function clear(){epoch.current++;running.current?.abort();running.current=null;setBusy(false);setPass("");setRepeat("");setUnlock("");setRow(null);setChecked(false);setPreview(null)}
 useEffect(()=>{const off=subscribeSession(()=>{clear();setNotice("Account session changed. Temporary cloud backup data cleared.")});return()=>{off();epoch.current++;running.current?.abort();running.current=null}},[]);
 useEffect(()=>{const change=()=>setPreview(null);window.addEventListener("storage",change);window.addEventListener("zakaria-personal-record-updated",change);return()=>{window.removeEventListener("storage",change);window.removeEventListener("zakaria-personal-record-updated",change)}},[]);
 async function perform(work:(signal:AbortSignal,valid:()=>boolean)=>Promise<void>){
  if(running.current||sessionStatus()!=="signed-in"||!stagingVaultEnabled())return;
  const ticket=++epoch.current,controller=new AbortController();running.current=controller;setBusy(true);setNotice("");setPreview(null);
  const valid=()=>ticket===epoch.current&&!controller.signal.aborted&&sessionStatus()==="signed-in";
  try{await work(controller.signal,valid)}catch(e){if(valid())setNotice(e instanceof Error?e.message:"Cloud operation failed. Recheck before retrying.")}
  finally{if(ticket===epoch.current){running.current=null;setBusy(false);setPass("");setRepeat("");setUnlock("")}}
 }
 const enabled=stagingVaultEnabled();
 return <details className="rc37-learning-card rc62-cloud-vault"><summary><strong>Encrypted cloud backup — staging</strong></summary>
 <p>Optional, disposable staging accounts only. Shared guest records are not account-owned. Do not upload real student data. One primary encrypted backup, no automatic sync, overwrite or cloud deletion. Only the five revision records and Dawah preparation are eligible here; prayer records remain in the local export.</p>
 {!enabled?<p role="status">Cloud backup disabled in this build.</p>:status!=="signed-in"?<p>Sign in to the dedicated staging account first.</p>:<>
 <button type="button" disabled={busy} onClick={()=>void perform(async(signal,valid)=>{setRow(null);setChecked(false);const found=await readStagingVault(signal);if(valid()){setRow(found);setChecked(true);setNotice(found?"Encrypted backup found. Unlock locally to preview.":"No cloud backup found for this account.")}})}>Check my encrypted backup</button>
 {checked&&!row&&<fieldset disabled={busy}><legend>Create a new encrypted backup</legend>
 <label>Cloud backup passphrase<input type="password" autoComplete="new-password" maxLength={256} value={pass} onChange={e=>setPass(e.target.value)}/></label>
 <label>Repeat cloud backup passphrase<input type="password" autoComplete="new-password" maxLength={256} value={repeat} onChange={e=>setRepeat(e.target.value)}/></label>
 <button type="button" disabled={pass.length<12||pass!==repeat} onClick={()=>{if(!window.confirm("Encrypt and upload a copy of selected guest learning records to this disposable staging account? No existing cloud record will be replaced."))return;void perform(async(signal,valid)=>{const entries=collectBackupEntries(window.localStorage,false);const encrypted=JSON.parse(await encryptLocalBackup(entries,pass)) as EncryptedEnvelope;if(!valid())return;setChecked(false);const created=await createStagingVault(encrypted,signal);if(valid()){setRow(created);setChecked(true);setNotice("Encrypted backup created and read back. Keep your passphrase separately.")}})}}>Create encrypted cloud backup</button>
 </fieldset>}
 {row&&<fieldset disabled={busy}><legend>Unlock existing cloud backup locally</legend><label>Cloud recovery passphrase<input type="password" autoComplete="off" maxLength={256} value={unlock} onChange={e=>setUnlock(e.target.value)}/></label><button type="button" disabled={unlock.length<12} onClick={()=>void perform(async(_signal,valid)=>{const entries=await decryptLocalBackup(JSON.stringify(row.envelope),unlock);if(valid()){if(Object.keys(entries).some(key=>!LEGACY_KEYS.includes(key as typeof LEGACY_KEYS[number])))throw Error("This cloud backup contains records outside the supported staging learning scope. Use local recovery instead.");setPreview(previewMissing(entries,window.localStorage));setNotice("Local recovery preview ready. Nothing restored.")}})}>Decrypt cloud backup and preview</button></fieldset>}
 {preview&&<section><p>Existing records are never overwritten.</p><ul>{preview.map(r=><li key={r.key}>{r.key}: {r.status}</li>)}</ul><button type="button" disabled={busy||!preview.some(r=>r.status==="missing")} onClick={()=>{const ticket=epoch.current;if(sessionStatus()!=="signed-in"||!window.confirm("Restore missing records only into shared guest browser storage?")||ticket!==epoch.current||sessionStatus()!=="signed-in"||!stagingVaultEnabled())return;try{const r=restoreOnlyMissing(preview,window.localStorage);setPreview(null);window.dispatchEvent(new Event("zakaria-personal-record-updated"));setNotice(r.restored+" missing records restored; "+r.skipped+" skipped.")}catch(e){setPreview(null);setNotice(e instanceof Error?e.message:"Restore blocked.")}}}>Restore missing cloud records only</button></section>}
 <button type="button" onClick={()=>{clear();setNotice("Temporary cloud data cleared. A submitted upload may still complete; recheck before retrying.")}}>Clear cloud backup form</button></>}
 <p role="status">{notice}</p></details>
}
