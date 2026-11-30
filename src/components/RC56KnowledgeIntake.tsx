import {useEffect,useState} from "react";
import {CATEGORY_LABELS,type KnowledgeCategory} from "../zakaria-ai/knowledge/types";
import {getModuleStatus} from "../zakaria-ai/knowledge/retrieval";
import {SOURCE_DIRECTORY} from "../features/rc52/websiteSources.mjs";
import {decodePacket,encodePacket,saveDraft,TABLIGH_TOPIC_LABELS,type SourceDraft, type TablighTopic} from "../features/rc56/knowledgePipeline.mjs";
import {subscribeSession} from "../features/rc35/stagingSession";
const blank=():SourceDraft=>({category:"islamic",language:"en",title:"",claim:"",sourceTitle:"",sourceReference:"",websiteId:"",reviewQuestion:"",tablighTopic:""});
const names={islamic:"General Islamic knowledge",quran:"Qur’an",hadith:"Hadith",worship:"Worship",tabligh:"Tabligh and Dawah",zakaria:"Zakaria community",rida:"Rida",community:"Community activities"} satisfies Record<KnowledgeCategory,string>;
export function RC56KnowledgeIntake(){
 const [draft,setDraft]=useState(blank),[rows,setRows]=useState<SourceDraft[]>([]),[editing,setEditing]=useState<number|null>(null),[raw,setRaw]=useState(""),[show,setShow]=useState(false),[notice,setNotice]=useState("");
 const [dirty,setDirty]=useState(false);
 const counts=getModuleStatus();
 const local=["zakaria","rida","community"].includes(draft.category);
 const reset=()=>{setDraft(blank());setEditing(null);setDirty(false)};
 useEffect(()=>subscribeSession(()=>{setDraft(blank());setEditing(null);setRows([]);setRaw("");setShow(false);setDirty(false);setNotice("Account session changed. Private draft packet cleared.")}),[]);
 useEffect(()=>{if(!dirty&&!rows.length&&!raw)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[dirty,rows.length,raw]);
 function change<K extends keyof SourceDraft>(k:K,v:SourceDraft[K]){setDraft(d=>({...d,[k]:v,...(k==="category"?{websiteId:"",tablighTopic:v==="tabligh"?"qualities":""}:{})}));setDirty(true)}
 function submit(){try{setRows(saveDraft(rows,draft,editing,SOURCE_DIRECTORY));reset();setShow(false);setNotice("Pending-review draft added to packet. Nothing approved or submitted.")}catch(e){setNotice(e instanceof Error?e.message:"Draft rejected.")}}
 function importPacket(){try{const next=decodePacket(raw,SOURCE_DIRECTORY);if((rows.length||dirty)&&!window.confirm("Replace the private packet and discard the current form draft? Nothing will be published."))return;setRows(next);reset();setRaw("");setShow(false);setNotice("Imported "+next.length+" pending-review drafts. None have been approved.")}catch(e){setNotice(e instanceof Error?e.message:"Import rejected.")}}
 function edit(i:number){if(dirty&&!window.confirm("Discard current form changes?"))return;setDraft({...rows[i]});setEditing(i);setDirty(false);setNotice("Editing draft "+(i+1)+".")}
 return <details className="rc37-learning-card rc56-intake"><summary><strong>Knowledge library · prepare editorial review packet</strong></summary>
 <h2>Knowledge content preparation</h2><p>Prepare source-backed candidate records for a qualified scholar or authorised committee to review outside this website. This is not an admin portal. A draft cannot be promoted, published or used in AI answers here. Do not enter names of private individuals, contact details or sensitive information.</p>
 <h3>Current repository inventory</h3><ul>{(Object.keys(names) as KnowledgeCategory[]).map(k=><li key={k}>{CATEGORY_LABELS[k]}: {counts[k]} stored records (not an approval count)</li>)}</ul>
 <form className="rc32-check-grid" onSubmit={e=>{e.preventDefault();submit()}}>
 <label>Knowledge category<select value={draft.category} onChange={e=>change("category",e.target.value as KnowledgeCategory)}>{(Object.keys(names) as KnowledgeCategory[]).map(k=><option key={k} value={k}>{names[k]}</option>)}</select></label>
 <label>Source language<select value={draft.language} onChange={e=>change("language",e.target.value as SourceDraft["language"])}><option value="en">English</option><option value="ar">Arabic</option><option value="ur">Urdu</option><option value="bn">Bengali</option></select></label>
 {draft.category==="tabligh"&&<label>Tabligh topic<select required value={draft.tablighTopic} onChange={e=>change("tablighTopic",e.target.value as TablighTopic)}><option value="">Choose a topic</option>{Object.entries(TABLIGH_TOPIC_LABELS).filter(([key])=>key!=="general").map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
 {draft.category==="tabligh"&&<p>Topic labels organise submissions only. They do not imply a ruling, required practice, local instruction or approval.</p>}
 {local&&<label>Optional listed Zakaria website source<select value={draft.websiteId} onChange={e=>change("websiteId",e.target.value)}><option value="">No listed page selected</option>{SOURCE_DIRECTORY.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>}
 {local&&draft.websiteId&&<p>Reference page (not evidence of approval): {SOURCE_DIRECTORY.find(s=>s.id===draft.websiteId)?.url}</p>}
 <label>Candidate title<input required maxLength={160} value={draft.title} onChange={e=>change("title",e.target.value)}/></label>
 <label>Candidate wording (unverified)<textarea required rows={4} maxLength={1600} value={draft.claim} onChange={e=>change("claim",e.target.value)}/></label>
 <label>Source title and edition<input required maxLength={240} value={draft.sourceTitle} onChange={e=>change("sourceTitle",e.target.value)}/></label>
 <label>Exact reference, page or source location (plain text)<textarea required rows={2} maxLength={400} value={draft.sourceReference} onChange={e=>change("sourceReference",e.target.value)}/></label>
 <label>Question or issue for qualified reviewer<textarea required rows={3} maxLength={800} value={draft.reviewQuestion} onChange={e=>change("reviewQuestion",e.target.value)}/></label>
 <button type="submit" disabled={rows.length>=20&&editing===null}>{editing===null?"Add pending-review draft":"Update pending-review draft"}</button>
 <button type="button" onClick={()=>{if(!dirty||window.confirm("Discard current form changes?"))reset()}}>Discard form draft</button>
 </form>
 <h3>Review packet · {rows.length}/20 drafts</h3>
 {rows.map((r,i)=><details key={i}><summary>{i+1}. {r.title} — pending review</summary><p>{names[r.category]} · {r.language}{r.category==="tabligh"?" · "+(TABLIGH_TOPIC_LABELS[r.tablighTopic as TablighTopic]||"General / legacy material"):""}</p><p dir="auto">{r.claim}</p><p>{r.sourceTitle} · {r.sourceReference}</p><p>{r.reviewQuestion}</p><button type="button" onClick={()=>edit(i)}>Edit pending draft {i+1}</button><button type="button" onClick={()=>{if(window.confirm("Remove this draft and discard any active form changes?")){setRows(old=>old.filter((_,j)=>j!==i));reset();setShow(false)}}}>Remove pending draft {i+1}</button></details>)}
 <button type="button" disabled={!rows.length||dirty} onClick={()=>setShow(v=>!v)}>{show?"Hide review packet":"Prepare review packet text"}</button>
 {show&&rows.length>0&&!dirty&&<label>Pending-review packet (plaintext; copy manually)<textarea readOnly rows={8} value={encodePacket(rows,SOURCE_DIRECTORY)}/></label>}
 <label>Paste pending-review packet<textarea maxLength={180000} rows={4} value={raw} onChange={e=>setRaw(e.target.value)}/></label>
 <button type="button" disabled={!raw.trim()} onClick={importPacket}>Validate and import pending packet</button>
 <button type="button" onClick={()=>{if(window.confirm("Clear all packet and form contents?")){setRows([]);reset();setRaw("");setShow(false);setNotice("Private packet cleared.")}}}>Clear knowledge packet</button>
 <p role="status">{notice}</p><p>Private temporary workspace. No automatic storage, submission, cloud access or approval. Copy your packet before leaving; plain text is not encrypted.</p>
 </details>
}
