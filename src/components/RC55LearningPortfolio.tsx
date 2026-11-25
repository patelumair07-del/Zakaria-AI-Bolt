import {useEffect,useState} from "react";
import type {CourseId} from "../features/rc32/legacyRecords";
import {COURSE_NAMES} from "../features/rc32/legacyRecords";
import {subscribeSession} from "../features/rc35/stagingSession";
import {captureEntry,decodePortfolio,encodePortfolio,entryKey,portfolioSummary,type ReviewEntry} from "../features/rc55/portfolio.mjs";
import {resolveReviewRound} from "../features/rc55/resolveRound";
import {RC54ReviewWorkshop} from "./RC54ReviewWorkshop";
import {RC58PortfolioTools} from "./RC58PortfolioTools";

export function RC55LearningPortfolio({course}:{course:CourseId}){
 const [entries,setEntries]=useState<ReviewEntry[]>([]);
 const [restore,setRestore]=useState<ReviewEntry|null>(null);
 const [input,setInput]=useState(""),[showExport,setShowExport]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>subscribeSession(()=>{setEntries([]);setRestore(null);setInput("");setShowExport(false);setNotice("Review portfolio cleared after account session change.")}),[]);
 useEffect(()=>{setRestore(null)},[course]);
 useEffect(()=>{if(!entries.length&&!input)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[entries.length,input]);
 const summary=portfolioSummary(entries,resolveReviewRound);
 function capture(entry:ReviewEntry){
  const duplicate=entries.some(e=>entryKey(e)===entryKey(entry));
  if(duplicate&&!window.confirm("Replace the earlier snapshot of this exact review target? Other rounds are unchanged."))return "Portfolio unchanged.";
  const next=captureEntry(entries,entry,resolveReviewRound,duplicate);
  setEntries(next);setNotice("Review snapshot added. It stays in this page until you leave or copy it.");return "Review snapshot added to portfolio.";
 }
 function importPortfolio(){
  try{
   const next=decodePortfolio(input,resolveReviewRound);
   if(entries.length&&!window.confirm("Replace the entire temporary portfolio with "+next.length+" imported rounds? Saved study records and the active workshop are unchanged."))return;
   setEntries(next);setInput("");setShowExport(false);setNotice("Validated "+next.length+" review rounds imported. Nothing saved to browser storage.");
  }catch(e){setNotice(e instanceof Error?e.message:"Import blocked.")}
 }
 return <>
  <RC54ReviewWorkshop key={course} course={course} onCapture={capture} restore={restore?.target.course===course?restore:null}/>
  <details className="rc37-learning-card rc55-portfolio"><summary><strong>Personal review portfolio · {entries.length}/12 rounds</strong></summary>
   <p>Collect review snapshots across all five courses while this Learning Goals page stays open. The portfolio is temporary, not a teacher record, and is not saved, synced or encrypted. Leaving this page, reloading or changing account sessions clears it. Copy the optional transfer text first if needed; it contains personal study outcomes.</p>
   <p>{summary.reviewed} of {summary.total} items reviewed across {summary.rounds} rounds. {summary.counts.teacher} teacher questions · {summary.counts.repeat} repetition · {summary.counts.prompted} prompted · {summary.counts.unreviewed} not reviewed. Counts may include overlapping portions and are not mastery grades.</p>
   {entries.length===0?<p>No snapshots yet. Start a workshop above and choose Add review to portfolio.</p>:<ol>
    {entries.map(e=>{const round=resolveReviewRound(e.target),key=entryKey(e);return <li key={key}><strong>{round.title}</strong><p>{e.marks.filter(m=>m!=="unreviewed").length}/{e.marks.length} reviewed · {e.marks.filter(m=>m==="teacher"||m==="repeat"||m==="prompted").length} flagged for follow-up</p>
    <button type="button" disabled={e.target.course!==course} onClick={()=>{if(!window.confirm("Load this snapshot into the workshop, replacing its temporary active round? Saved records are unchanged."))return;setRestore({...e,marks:[...e.marks]});setNotice("Snapshot opened in the current workshop. Edit and capture again to update the portfolio.")}}>Open in workshop</button>
    {e.target.course!==course&&<p>Select {COURSE_NAMES[e.target.course]} above to open this round.</p>}
    <button type="button" onClick={()=>{if(window.confirm("Remove only this portfolio snapshot?")){setEntries(old=>old.filter(item=>entryKey(item)!==key));setNotice("Snapshot removed.")}}}>Remove snapshot</button></li>})}
   </ol>}
   <div className="rc54-page-controls"><button type="button" disabled={!entries.length} onClick={()=>setShowExport(v=>!v)}>{showExport?"Hide transfer text":"Prepare portfolio transfer text"}</button><button type="button" disabled={!entries.length} onClick={()=>{if(window.confirm("Clear the temporary portfolio? The active workshop and saved study records remain unchanged.")){setEntries([]);setShowExport(false);setNotice("Portfolio cleared.")}}}>Clear portfolio</button></div>
   {showExport&&entries.length>0&&<label className="rc54-report">Portfolio transfer text (plaintext; copy manually and keep private)<textarea readOnly rows={8} value={encodePortfolio(entries,resolveReviewRound)}/></label>}
   <label className="rc54-report">Paste portfolio transfer text<textarea rows={5} maxLength={24000} value={input} onChange={e=>setInput(e.target.value)}/></label>
   <button type="button" disabled={!input.trim()} onClick={importPortfolio}>Validate and import portfolio</button>
   <button type="button" disabled={!input} onClick={()=>setInput("")}>Clear pasted text</button>
   <p role="status">{notice}</p>
   <RC58PortfolioTools entries={entries} onImport={rows=>{setEntries(rows);setInput("");setShowExport(false);setNotice("Encrypted transfer imported into temporary portfolio.")}}/>
  </details>
 </>;
}
