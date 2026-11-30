import {useEffect,useRef,useState} from "react";
import {COURSE_NAMES} from "../features/rc32/legacyRecords";
import {MARK_LABELS} from "../features/rc54/reviewSession";
import {subscribeSession} from "../features/rc35/stagingSession";
import {encodePortfolio,decodePortfolio,validateEntries,type ReviewEntry} from "../features/rc55/portfolio.mjs";
import {resolveReviewRound} from "../features/rc55/resolveRound";
import {encryptPortfolio,decryptPortfolio,buildFollowUp,followUpText} from "../features/rc58/portfolioTools.mjs";
export function RC58PortfolioTools({entries,onImport}:{entries:ReviewEntry[];onImport:(rows:ReviewEntry[])=>void}){
 const [budget,setBudget]=useState(30),[showPlan,setShowPlan]=useState(false),[pass,setPass]=useState(""),[repeat,setRepeat]=useState(""),[cipher,setCipher]=useState(""),[incoming,setIncoming]=useState(""),[unlock,setUnlock]=useState(""),[preview,setPreview]=useState<ReviewEntry[]|null>(null),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const generation=useRef(0),running=useRef(false);
 const clear=()=>{generation.current++;setPass("");setRepeat("");setCipher("");setIncoming("");setUnlock("");setPreview(null);setShowPlan(false)};
 useEffect(()=>{const off=subscribeSession(()=>{clear();setBudget(30);setNotice("Account session changed; transfer cleared.")});return()=>{off();generation.current++}},[]);
 useEffect(()=>{generation.current++;setCipher("");setPreview(null);setPass("");setRepeat("");setUnlock("");setNotice("")},[entries]);
 const plan=buildFollowUp(entries,resolveReviewRound,validateEntries,budget);
 async function encrypt(){
  if(running.current)return;
  if(!entries.length||pass!==repeat){setNotice("Add review snapshots and enter matching passphrases.");return}
  running.current=true;setBusy(true);setCipher("");setPreview(null);const ticket=++generation.current;
  try{const text=await encryptPortfolio(encodePortfolio(entries,resolveReviewRound),pass);if(ticket===generation.current){setCipher(text);setNotice("Encrypted transfer prepared. Copy the encrypted text; keep the passphrase separately.")}}
  catch(e){if(ticket===generation.current)setNotice(e instanceof Error?e.message:"Encryption failed.")}
  finally{running.current=false;setBusy(false);if(ticket===generation.current){setPass("");setRepeat("")}}
 }
 async function decrypt(){
  if(running.current)return;
  running.current=true;setBusy(true);setPreview(null);setCipher("");const ticket=++generation.current;
  try{const raw=await decryptPortfolio(incoming,unlock);const rows=decodePortfolio(raw,resolveReviewRound);if(ticket===generation.current){setPreview(rows);setNotice("Encrypted portfolio validated. Review before replacing the temporary portfolio.")}}
  catch(e){if(ticket===generation.current)setNotice(e instanceof Error?e.message:"Import blocked.")}
  finally{running.current=false;setBusy(false);if(ticket===generation.current)setUnlock("")}
 }
 return <details className="rc37-learning-card rc58-portfolio-tools"><summary><strong>Follow-up planner and encrypted transfer</strong></summary>
 <h3>Personal follow-up planner</h3><p>Overlapping Hifz portions are counted once per ayah, using the most cautious self-reported outcome. Teacher questions remain separate. Five-minute practice blocks are suggestions, not a grade or assignment.</p>
 <label>Available practice minutes<select value={budget} onChange={e=>{setBudget(Number(e.target.value));setShowPlan(false)}}>{Array.from({length:24},(_,i)=>(i+1)*5).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
 <p>{plan.unique} distinct items from {plan.observations} observations · {plan.teacher.length} teacher questions · {plan.plannedMinutes}/{plan.budget} minutes planned · {plan.remaining.length} practice items remaining.</p>
 {([{title:"Ask your teacher",items:plan.teacher},{title:"Suggested practice",items:plan.scheduled},{title:"Remaining follow-up",items:plan.remaining}]).map(group=><details key={group.title}><summary>{group.title} ({group.items.length})</summary><ul>{group.items.map(x=><li key={x.id}>{COURSE_NAMES[x.course]} · {x.label} — {MARK_LABELS[x.mark]}{x.stages.length?" · "+x.stages.join(", "):""}</li>)}</ul></details>)}
 <button type="button" disabled={!entries.length} onClick={()=>setShowPlan(v=>!v)}>{showPlan?"Hide follow-up report":"Prepare follow-up report"}</button>
 {showPlan&&entries.length>0&&<label>Private follow-up report (plaintext)<textarea readOnly rows={8} value={followUpText(plan)}/></label>}
 <h3>Encrypted portfolio transfer</h3><p>Separate from the original seven-record encrypted backup. No upload, automatic sync or storage. Copy ciphertext to transfer between devices manually. Losing the passphrase prevents recovery.</p>
 <fieldset disabled={busy}><legend>Encrypt current portfolio</legend><label>Portfolio passphrase<input type="password" autoComplete="new-password" maxLength={256} value={pass} onChange={e=>setPass(e.target.value)}/></label><label>Repeat portfolio passphrase<input type="password" autoComplete="new-password" maxLength={256} value={repeat} onChange={e=>setRepeat(e.target.value)}/></label><button type="button" disabled={!entries.length||pass.length<12||pass!==repeat} onClick={encrypt}>Encrypt portfolio text</button></fieldset>
 {cipher&&<label>Encrypted portfolio text (copy manually)<textarea readOnly rows={6} value={cipher}/></label>}
 <fieldset disabled={busy}><legend>Unlock encrypted portfolio</legend><label>Paste encrypted portfolio text<textarea rows={5} maxLength={50000} value={incoming} onChange={e=>{setIncoming(e.target.value);setPreview(null);setNotice("")}}/></label><label>Unlock portfolio passphrase<input type="password" autoComplete="off" maxLength={256} value={unlock} onChange={e=>{setUnlock(e.target.value);setPreview(null)}}/></label><button type="button" disabled={!incoming.trim()||unlock.length<12} onClick={decrypt}>Decrypt and validate portfolio</button></fieldset>
 {preview&&<section><p role="status">{preview.length} validated snapshots. No changes applied.</p><button type="button" disabled={busy} onClick={()=>{if(window.confirm("Replace only the temporary review portfolio? The active workshop and saved study records remain unchanged.")){onImport(preview);clear();setNotice("Encrypted portfolio imported.")}}}>Replace temporary portfolio</button></section>}
 <button type="button" onClick={()=>{clear();setNotice("Private transfer cleared. Pending results will be discarded.")}}>Clear secure transfer</button><p role="status">{notice}</p>
 </details>
}
