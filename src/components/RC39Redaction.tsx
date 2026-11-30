
import {useState} from "react";
import type {NotebookItem} from "../features/rc38/notebook";
import {redactionDraft,redactLiteral,redactedText} from "../features/rc39/redaction";
import {draftExport} from "../features/rc32/legacyRecords";
export function RC39Redaction({note,onClose}:{note:NotebookItem;onClose:()=>void}){
 const [draft,setDraft]=useState(()=>redactionDraft(note)),[term,setTerm]=useState(""),[confirmed,setConfirmed]=useState(false),[status,setStatus]=useState("");
 function edit(field:keyof typeof draft,value:string){setDraft(old=>({...old,[field]:value}));setConfirmed(false)}
 return <section className="rc37-learning-card" aria-label="Redacted export preview"><h3>Review and remove private information</h3><p>This is a separate editable copy. Your original note is not changed. Exact-text removal is case-sensitive and does not find all personal information automatically.</p>
 <label>Export title<input value={draft.title} maxLength={2500} onChange={e=>edit("title",e.target.value)}/></label>
 <label className="rc32-vertical-label">Export note<textarea value={draft.answer} maxLength={25000} rows={5} onChange={e=>edit("answer",e.target.value)}/></label>
 <label>Export reference<input value={draft.reference} maxLength={2500} onChange={e=>edit("reference",e.target.value)}/></label>
 <label>Exact text to remove<input value={term} maxLength={250} onChange={e=>setTerm(e.target.value)}/></label>
 <button type="button" disabled={!term.trim()} onClick={()=>{try{const next=redactLiteral(draft,term);redactedText(next);setDraft(next);setTerm("");setConfirmed(false);setStatus("Exact matches replaced. Review all fields.")}catch(e){setStatus(e instanceof Error?e.message:"Unable to redact.")}}}>Remove exact text</button>
 <h4>Plaintext export preview</h4><pre className="rc36-draft">{(()=>{try{return redactedText(draft)}catch{return "Enter a valid note to preview."}})()}</pre>
 <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I have reviewed the entire copy for personal information</label>
 <div className="rc32-editor-controls"><button type="button" disabled={!confirmed||!draft.answer.trim()} onClick={()=>{try{draftExport("zakaria-reviewed-learning-note.txt",redactedText(draft));setStatus("Reviewed copy exported locally.")}catch(e){setStatus(e instanceof Error?e.message:"Export unavailable.")}}}>Export reviewed copy</button><button type="button" onClick={onClose}>Close export preview</button></div><p role="status">{status}</p></section>
}
