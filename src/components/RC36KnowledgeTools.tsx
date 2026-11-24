import {useState} from "react";
import {Link} from "react-router-dom";
import {SURAHS,getSurahMeta} from "../zakaria-ai/quran/surahs";
import {findSurahs,verseLink,QUESTION_TOPICS,scholarDraft,REVIEW_STEPS} from "../features/rc36/referenceTools";
import {practiceQuestion} from "../features/rc38/surahPractice";
import {draftExport} from "../features/rc32/legacyRecords";
function SurahPractice(){
 const [index,setIndex]=useState(0),[choice,setChoice]=useState<number|null>(null);
 const question=practiceQuestion(index);
 return <section className="rc37-learning-card"><h2>Surah number practice</h2><p>Optional recognition exercise, not a recitation or memorisation assessment.</p><p>Which number is {question.name}? <span lang="ar" dir="rtl">{question.arabic}</span></p><div className="rc32-editor-controls">{question.options.map(n=><button key={n} type="button" aria-pressed={choice===n} disabled={choice!==null} onClick={()=>setChoice(n)}>{n}</button>)}</div><p role="status">{choice===null?"Choose a surah number.":choice===question.number?"Correct reference.":"The correct number is "+question.number+"."}</p><button type="button" onClick={()=>{setIndex(i=>(i+1)%114);setChoice(null)}}>Next surah question</button><p>Question {index+1} of 114 · no saved score</p></section>
}
function QuranDirectory({browse}:{browse:boolean}){
 const [query,setQuery]=useState(""),[surah,setSurah]=useState("1"),[ayah,setAyah]=useState("1"),[show,setShow]=useState(12);
 const results=findSurahs(query),meta=getSurahMeta(Number(surah)),url=verseLink(surah,ayah);
 return <>
  <h1>{browse?"Surah directory":"Qur’an reference finder"}</h1>
  {browse&&<SurahPractice/>}
  <p>Browse the existing 114-surah metadata and validate a verse number before opening its source. This tool does not retrieve verse text, verify tafsir or provide a religious ruling.</p>
  <label className="rc32-vertical-label">Search surahs by name or number<input type="search" value={query} maxLength={100} onChange={e=>{setQuery(e.target.value);setShow(12)}}/></label>
  <p role="status">{results.length} matching surahs</p>
  <ul className="rc36-directory">{results.slice(0,show).map(s=><li key={s.number}><div><strong>{s.number}. {s.englishName}</strong> <span lang="ar" dir="rtl">{s.name}</span><p>{s.englishNameTranslation} · {s.numberOfAyahs} verses</p></div><button type="button" onClick={()=>{setSurah(String(s.number));setAyah("1")}}>Select {s.englishName}</button></li>)}</ul>
  {results.length>show&&<button type="button" onClick={()=>setShow(n=>n+12)}>Show 12 more</button>}
  <fieldset className="rc32-check-grid"><legend>Check a verse reference</legend>
   <label>Surah<select value={surah} onChange={e=>{setSurah(e.target.value);setAyah("1")}}>{SURAHS.map(s=><option key={s.number} value={s.number}>{s.number}. {s.englishName}</option>)}</select></label>
   <label>Verse number<input type="number" inputMode="numeric" min="1" max={meta?.numberOfAyahs??1} step="1" value={ayah} onChange={e=>setAyah(e.target.value)}/></label>
   <p role="status">{url?"Valid reference: "+surah+":"+ayah+". Text and interpretation have not been checked.":"Enter a verse number from 1 to "+(meta?.numberOfAyahs??1)+"."}</p>
   {url&&<a href={url} target="_blank" rel="noopener noreferrer">Open verse on Quran.com</a>}
  </fieldset>
  <p><Link to="/source-review">Source review checklist</Link> · <Link to="/scholar">Prepare a scholar question</Link></p>
 </>;
}
function ScholarPreparation(){
 const [topic,setTopic]=useState<string>(QUESTION_TOPICS[0]),[question,setQuestion]=useState(""),[context,setContext]=useState(""),[reference,setReference]=useState(""),[preview,setPreview]=useState(""),[status,setStatus]=useState("");
 function edit(fn:(s:string)=>void,value:string){fn(value);setPreview("");setStatus("Draft changed. Nothing sent or saved.")}
 return <>
  <h1>Prepare a question for a scholar</h1>
  <p>Organise a private question to discuss with a qualified scholar. This is not a messaging service, a fatwa or an appointment. No contact information, personal identifiers or sensitive details are required.</p>
  <form className="rc32-check-grid" onSubmit={e=>{e.preventDefault();try{setPreview(scholarDraft(topic,question,context,reference));setStatus("Draft ready for your own review. Nothing sent.")}catch(err){setStatus(err instanceof Error?err.message:"Unable to prepare draft.")}}}>
   <label>Topic<select value={topic} onChange={e=>edit(setTopic,e.target.value)}>{QUESTION_TOPICS.map(t=><option key={t}>{t}</option>)}</select></label>
   <label className="rc32-vertical-label">Your question<textarea required maxLength={2000} rows={4} value={question} onChange={e=>edit(setQuestion,e.target.value)}/></label>
   <label className="rc32-vertical-label">Relevant context (optional)<textarea maxLength={1500} rows={3} value={context} onChange={e=>edit(setContext,e.target.value)}/></label>
   <label className="rc32-vertical-label">Reference to check (optional)<input maxLength={300} value={reference} onChange={e=>edit(setReference,e.target.value)}/></label>
   <button type="submit">Review question draft</button>
  </form>
  {preview&&<section><h2>Private draft — not submitted</h2><pre className="rc36-draft">{preview}</pre><button type="button" onClick={()=>{try{draftExport("zakaria-private-scholar-question.txt",preview);setStatus("Local draft exported. Nothing sent.")}catch{setStatus("Export unavailable.")}}}>Export private draft</button></section>}
  <button type="button" onClick={()=>{setQuestion("");setContext("");setReference("");setTopic(QUESTION_TOPICS[0]);setPreview("");setStatus("In-memory draft cleared.")}}>Clear draft</button>
  <p role="status">{status}</p><p>Drafts disappear when leaving this page or refreshing. Export only if you want a local plaintext copy.</p>
 </>;
}
function SourceReview(){
 const [checks,setChecks]=useState<boolean[]>(REVIEW_STEPS.map(()=>false));
 return <><h1>Source review checklist</h1><p>A personal verification aid, not an authenticity assessment. Checking every item does not establish that a claim is correct.</p>
 <fieldset className="rc32-check-grid"><legend>Before relying on or sharing a claim</legend>{REVIEW_STEPS.map((step,i)=><label key={step}><input type="checkbox" checked={checks[i]} onChange={e=>setChecks(old=>old.map((v,j)=>i===j?e.target.checked:v))}/>{step}</label>)}</fieldset>
 <p role="status">{checks.filter(Boolean).length} of {REVIEW_STEPS.length} personal review steps checked. No source has been verified by this tool.</p>
 <button type="button" onClick={()=>setChecks(REVIEW_STEPS.map(()=>false))}>Reset review checklist</button>
 <p><Link to="/quran-references">Find a Qur’an reference</Link> · <Link to="/scholar">Prepare a scholar question</Link></p></>;
}
export function RC36KnowledgeTools({route}:{route:"surah"|"quran-references"|"scholar"|"source-review"}){
 return <section className="rc32-tool rc32-editor"><p className="rc32-eyebrow">INDEPENDENT LEARNING TOOLS · NATIVE CANDIDATE</p>
 {route==="scholar"?<ScholarPreparation/>:route==="source-review"?<SourceReview/>:<QuranDirectory browse={route==="surah"}/>}
 <p><Link to={"/legacy-fallback?route="+route}>Original preserved route</Link> · <Link to="/">Home</Link></p></section>;
}
