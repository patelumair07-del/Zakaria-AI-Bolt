import {useEffect,useRef,useState} from "react";
import {subscribeSession} from "../features/rc35/stagingSession";
import {draftExport} from "../features/rc32/legacyRecords";
import {canonicalReference,updateDossier,removeDossier,summarizeDossier,exportDossier,type ReviewEntry,type ReviewKind} from "../features/rc47/reviewDossier.mjs";
const blank=():ReviewEntry=>({kind:"quran",claim:"",notes:"",source:"",question:"",reference:"",checks:[false,false,false,false]});
const labels=["Located the original source","Checked wording and translation","Considered context and attribution","Identified unresolved points for a qualified reviewer"];
const names:Record<ReviewKind,string>={quran:"Qur’an",hadith:"Hadith",fiqh:"Fiqh",other:"Other"};
export function RC47SourceWorkspace(){
 const [items,setItems]=useState<ReviewEntry[]>([]),[draft,setDraft]=useState(blank),[editing,setEditing]=useState<number|null>(null),[status,setStatus]=useState("No review items added."),[preview,setPreview]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>subscribeSession(()=>{setItems([]);setDraft(blank());setEditing(null);setPreview(false);setStatus("Session changed. Private review workspace cleared.")}),[]);
 const summary=summarizeDossier(items);
 function change<K extends keyof ReviewEntry>(key:K,value:ReviewEntry[K]){setDraft(d=>({...d,[key]:value}));setPreview(false)}
 function reset(){setDraft(blank());setEditing(null);setPreview(false)}
 function add(){try{setItems(updateDossier(items,draft,editing));reset();setStatus(editing===null?"Review item added. Nothing verified or submitted.":"Review item updated. Nothing verified or submitted.")}catch(e){setStatus(e instanceof Error?e.message:"Unable to add review item.")}}
 function edit(i:number){setDraft({...items[i],checks:[...items[i].checks]});setEditing(i);setPreview(false);heading.current?.focus()}
 function remove(i:number){if(!window.confirm("Remove this personal review item?"))return;setItems(removeDossier(items,i));reset();setStatus("Review item removed.")}
 function clear(){if(!window.confirm("Clear all review items and the current draft?"))return;setItems([]);reset();setStatus("Workspace cleared.")}
 return <details className="rc37-learning-card"><summary>Structured source review workspace</summary>
 <h2 ref={heading} tabIndex={-1}>Compare claims and prepare evidence</h2>
 <p>Compare up to 12 source questions. Only reference boundaries are checked automatically; notes and checklist marks are your own, not verified religious evidence. Nothing is saved, synced or submitted. Export creates a private plaintext copy.</p>
 <form className="rc32-check-grid" onSubmit={e=>{e.preventDefault();add()}}>
 <label>Source category<select value={draft.kind} onChange={e=>{setDraft(d=>({...d,kind:e.target.value as ReviewKind,reference:"",checks:[false,false,false,false]}));setPreview(false)}}>{Object.entries(names).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
 <label>Claim or question<textarea required maxLength={1000} rows={3} value={draft.claim} onChange={e=>change("claim",e.target.value)}/></label>
 {draft.kind==="quran"&&<label>Qur’an verse or range<input required maxLength={40} placeholder="2:255 or 1:1-7" value={draft.reference} onChange={e=>change("reference",e.target.value)}/></label>}
 <label>Source title or edition (personal note)<input maxLength={300} value={draft.source} onChange={e=>change("source",e.target.value)}/></label>
 <label>Comparison notes<textarea maxLength={1500} rows={3} value={draft.notes} onChange={e=>change("notes",e.target.value)}/></label>
 <label>Question for a qualified reviewer<textarea maxLength={500} rows={2} value={draft.question} onChange={e=>change("question",e.target.value)}/></label>
 <fieldset><legend>Personal review steps</legend>{labels.map((label,i)=><label key={label}><input type="checkbox" checked={draft.checks[i]} onChange={e=>change("checks",draft.checks.map((v,j)=>i===j?e.target.checked:v))}/>{label}</label>)}</fieldset>
 <button type="submit" disabled={items.length>=12&&editing===null}>{editing===null?"Add source review item":"Update source review item"}</button><button type="button" onClick={reset}>Discard current draft</button>
 </form>
 <p role="status">{status}</p><p>{summary.items}/12 items · {summary.checks}/{summary.totalChecks} personal checks · {summary.questions} reviewer questions · {summary.linkedReferences} Qur’an reference links</p>
 {items.map((item,i)=>{const ref=item.reference?canonicalReference(item.reference):null;return <details key={i}><summary>{i+1}. {names[item.kind]} · {item.claim.slice(0,70)}</summary><p>{item.claim}</p>{ref&&<p><a href={ref.url} target="_blank" rel="noopener noreferrer">Open reference {ref.label}</a> (text not verified)</p>}<p>{item.source||"No personal source title."}</p><p>{item.notes||"No comparison notes."}</p><p>{item.question||"No reviewer question."}</p><p>{item.checks.filter(Boolean).length}/4 personal review steps checked · unverified</p><button type="button" onClick={()=>edit(i)}>Edit review item {i+1}</button><button type="button" onClick={()=>remove(i)}>Remove review item {i+1}</button></details>})}
 <button type="button" disabled={!items.length||editing!==null} onClick={()=>setPreview(v=>!v)}>{preview?"Hide dossier preview":"Preview personal dossier"}</button><button type="button" onClick={clear}>Clear source workspace</button>
 {preview&&items.length>0&&<><pre className="rc36-draft">{exportDossier(items)}</pre><button type="button" onClick={()=>{try{draftExport("zakaria-personal-source-review.txt",exportDossier(items));setStatus("Private plaintext dossier exported. Nothing submitted.")}catch{setStatus("Export unavailable.")}}}>Export personal dossier</button></>}
 </details>;
}
