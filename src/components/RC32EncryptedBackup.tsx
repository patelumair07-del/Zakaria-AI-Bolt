import {subscribeSession} from "../features/rc35/stagingSession";
import {RC42PrivacyInventory} from "./RC42PrivacyInventory";
import {useEffect,useRef,useState,type ChangeEvent} from "react";
import {Link} from "react-router-dom";
import {collectBackupEntries,decryptLocalBackup,encryptLocalBackup,previewMissing,restoreOnlyMissing,secureCryptoAvailable,createTransferReceipt,type TransferReceipt,type PreviewRow} from "../features/rc32/vaultBackup";
export function RC32EncryptedBackup(){
 const [pass,setPass]=useState(""),[confirm,setConfirm]=useState(""),[importPass,setImportPass]=useState("");
 const [file,setFile]=useState<string|null>(null),[preview,setPreview]=useState<PreviewRow[]|null>(null);
 const [status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const [includePrayer,setIncludePrayer]=useState(false);
 const selection=useRef(0),running=useRef(false),fileInput=useRef<HTMLInputElement>(null);
 useEffect(()=>()=>{selection.current++},[]);
 const [receipt,setReceipt]=useState<TransferReceipt|null>(null);
 function clearForm(message:string){
  selection.current++;setPass("");setConfirm("");setImportPass("");setPreview(null);setFile(null);setReceipt(null);
  if(fileInput.current)fileInput.current.value="";
  setStatus(message);
 }
 useEffect(()=>subscribeSession(()=>clearForm("Account session changed. Backup form cleared; any pending result discarded.")),[]);

 useEffect(()=>{
  if(preview===null)return;
  const changed=(e:StorageEvent)=>{if(e.key===null||e.key.startsWith("zakaria_revision_session_v1_")||e.key==="zakaria_dawah_prep_v1"||e.key==="zakaria_portable_prayers_v1"||e.key==="zakaria_dawah_conversation_v1"){
   setPreview(null);setStatus("Saved records changed in another tab. Unlock the backup again before restoring.");
  }};
  window.addEventListener("storage",changed);return()=>window.removeEventListener("storage",changed);
 },[preview]);
 const handleFile=async(e:ChangeEvent<HTMLInputElement>)=>{
  const ticket=++selection.current;
  setPreview(null);setFile(null);setImportPass("");setStatus("");setReceipt(null);
  const selected=e.target.files?.[0];
  if(!selected)return;
  if(selected.size>4_200_000){setStatus("Encrypted file exceeds 4.2 MB limit.");return;}
  try{const raw=await selected.text();if(ticket!==selection.current)return;setFile(raw);setStatus("Encrypted file selected. Enter the backup passphrase to preview, not to upload.");}
  catch{if(ticket===selection.current)setStatus("Cannot read the selected encrypted file.");}
 };
 const exportVault=async()=>{
  if(running.current)return;running.current=true;
  setBusy(true);setStatus("");setReceipt(null);setPreview(null);setImportPass("");
  const ticket=selection.current;
  try{
   if(pass!==confirm)throw Error("The export passphrases must match.");
   const entries=collectBackupEntries(window.localStorage,includePrayer);
   const text=await encryptLocalBackup(entries,pass);
   if(ticket!==selection.current)return;
   const url=URL.createObjectURL(new Blob([text],{type:"application/json"}));
   const link=document.createElement("a");
   link.href=url;link.download="zakaria-personal-encrypted-vault.json";
   document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),2000);
   setReceipt(createTransferReceipt("encrypted-export",Object.keys(entries).length));
   setPass("");setConfirm("");
   setStatus("Encrypted local file created. Keep the passphrase separately; losing it makes recovery impossible.");
  }catch(e){if(ticket===selection.current)setStatus(e instanceof Error?e.message:"Encrypted export failed; no plaintext fallback.");}
  finally{running.current=false;setBusy(false);if(ticket===selection.current){setPass("");setConfirm("");}}
 };
 const previewVault=async()=>{
  if(running.current)return;running.current=true;
  setBusy(true);setStatus("");setPreview(null);setReceipt(null);setPass("");setConfirm("");
  const ticket=selection.current;
  try{
   if(file===null)throw Error("Select an encrypted backup file.");
   const entries=await decryptLocalBackup(file,importPass);
   if(ticket!==selection.current)return;
   const next=previewMissing(entries,window.localStorage);
   setPreview(next);setImportPass("");
   setStatus("Decryption succeeded locally. Inspect missing, identical, conflict and blocked statuses before restoring.");
  }catch(e){if(ticket===selection.current)setStatus(e instanceof Error?e.message:"Backup preview failed.");}
  finally{running.current=false;setBusy(false);if(ticket===selection.current)setImportPass("");}
 };
 const restore=()=>{
  if(!preview||busy||running.current)return;
  const count=preview.filter(row=>row.status==="missing").length;
  if(count===0){setStatus("No missing records to restore. Existing data remains untouched.");return;}
  if(!window.confirm("Restore "+count+" missing records? Existing records will not be overwritten."))return;
  try{
   const result=restoreOnlyMissing(preview,window.localStorage);
   setPreview(null);setFile(null);setImportPass("");if(fileInput.current)fileInput.current.value="";
   window.dispatchEvent(new Event("zakaria-personal-record-updated"));
   setReceipt(createTransferReceipt("missing-only-restore",result.restored));
   setStatus(result.restored+" missing records restored. "+result.skipped+" existing or unreadable records left untouched.");
  }catch(e){setPreview(null);setStatus(e instanceof Error?e.message:"Recovery was blocked.");}
 };
 return <section className="rc32-tool rc32-editor" aria-labelledby="rc32-backup-heading">
  <p className="rc32-eyebrow">OFFLINE · ON-DEVICE CRYPTOGRAPHY · NO CLOUD UPLOAD</p>
  <h1 id="rc32-backup-heading">Encrypted personal learning backup</h1>
  <p>Compatible with the recovered RC23 RC9 encrypted format for the seven original record types, plus the new private Dawah conversation plan. The plan is included automatically when present; personal Salah/prayer timetables remain optional. Older encrypted files remain readable. Exact RC31 archive parity is not verified.</p>
  <p>Downloaded HTML and this website use different storage origins. Transfer records only by an explicit encrypted export and import.</p>
  {!secureCryptoAvailable()&&<p role="alert">Secure cryptography is unavailable. Encryption and recovery are disabled; no plaintext fallback.</p>}
  <fieldset className="rc32-check-grid" disabled={!secureCryptoAvailable()||busy}>
   <legend>1. Export an encrypted local backup</legend>
   <label className="rc32-vertical-label">New passphrase (12–256 characters)<input type="password" autoComplete="new-password" value={pass}
    onChange={e=>setPass(e.target.value)} minLength={12} maxLength={256}/></label>
   <label className="rc32-vertical-label">Repeat passphrase<input type="password" autoComplete="new-password" value={confirm}
    onChange={e=>setConfirm(e.target.value)} minLength={12} maxLength={256}/></label>
   <label><input type="checkbox" checked={includePrayer} onChange={e=>setIncludePrayer(e.target.checked)}/> Include saved personal prayer timetables (optional)</label>
   <button type="button" onClick={exportVault}>Encrypt and download</button>
  </fieldset>
  <fieldset className="rc32-check-grid" disabled={!secureCryptoAvailable()||busy}>
   <legend>2. Preview encrypted import</legend>
   <label className="rc32-vertical-label">Encrypted JSON backup<input ref={fileInput} type="file" accept=".json,application/json" onChange={handleFile}/></label>
   <label className="rc32-vertical-label">Backup passphrase<input type="password" autoComplete="off" value={importPass}
    onChange={e=>setImportPass(e.target.value)} maxLength={256}/></label>
   <button type="button" onClick={previewVault} disabled={!file||busy}>Decrypt and preview</button>
  </fieldset>
  {preview&&<section className="rc32-backup-preview" aria-labelledby="rc32-backup-preview-heading">
   <h2 id="rc32-backup-preview-heading">Restore preview — no records written yet</h2>
   <ul>{preview.map(row=><li key={row.key}><strong>{row.key}</strong><span>{row.status}</span></li>)}</ul>
   <p>Only records marked <strong>missing</strong> can be restored. Conflicting and unreadable records will remain untouched.</p>
   <button type="button" disabled={busy} onClick={restore}>Restore missing records only</button>
   <button type="button" disabled={busy} onClick={()=>clearForm("Preview cancelled. No records changed.")}>Cancel</button>
  </section>}
  <button type="button" onClick={()=>clearForm(running.current?"Form cleared. The pending cryptographic result will be discarded; no additional records will be written.":"Backup form and temporary preview cleared.")}>Clear backup form</button>
  {receipt&&<div className="rc32-backup-receipt">
    <p>Content-free local transfer receipt available. It does not prove cloud sync or official approval.</p>
    <button type="button" onClick={()=>{
      const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:"application/json"}));
      const a=document.createElement("a");a.href=url;a.download="zakaria-transfer-receipt.json";
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    }}>Download content-free transfer receipt</button>
  </div>}
  <p role="status">{status}</p>
  <RC42PrivacyInventory/>
  <p><Link to="/learning-goals">Study sessions</Link> · <Link to="/activities">Dawah checklist</Link> · <Link to="/today">Today</Link> · <Link to="/salah">Personal prayer timetable</Link></p>
 </section>;
}
