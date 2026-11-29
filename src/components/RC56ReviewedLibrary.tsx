import {useEffect,useState} from "react";
import "../styles/rc56-knowledge.css";
import {CATEGORY_LABELS,type KnowledgeCategory,type RetrievalResult} from "../zakaria-ai/knowledge/types";
import {retrieveKnowledge,ALL_KNOWLEDGE_CATEGORIES,getVerifiedModuleStatus} from "../zakaria-ai/knowledge/retrieval";
import {subscribeSession} from "../features/rc35/stagingSession";
export function RC56ReviewedLibrary(){
 const [query,setQuery]=useState(""),[category,setCategory]=useState<KnowledgeCategory|"all">("all"),[result,setResult]=useState<RetrievalResult|null>(null);
 const coverage=getVerifiedModuleStatus(),totalApproved=Object.values(coverage).reduce((sum,count)=>sum+count,0);
 useEffect(()=>subscribeSession(()=>{setQuery("");setCategory("all");setResult(null)}),[]);
 return <details className="rc37-learning-card rc56-library"><summary><strong>Search reviewed knowledge library</strong></summary>
 <h2>Reviewed knowledge search</h2><p>Searches only the repository’s approved, correctly attributed records. Matching is deterministic: titles rank above body text and source metadata; Arabic diacritics and common Latin accents are normalised for discovery. The original record wording is displayed unchanged. No personal draft is searched, no AI answer is generated, and nothing is uploaded. Even a reviewed record is not a personalised religious ruling.</p>
 <section className="rc56-coverage" aria-label="Reviewed library coverage">
  <p><strong>{totalApproved}</strong> approved records across {ALL_KNOWLEDGE_CATEGORIES.length} categories.</p>
  <details><summary>See reviewed-library coverage by category</summary>
   <ul>{ALL_KNOWLEDGE_CATEGORIES.map(k=><li key={k}>{CATEGORY_LABELS[k]}: {coverage[k]}</li>)}</ul>
  </details>
  {totalApproved===0&&<p role="status">This candidate does not yet contain approved knowledge records. Search will return no religious content until records have completed the required review process.</p>}
  {totalApproved>0&&<p>Counts reflect repository metadata checks, not an independent audit or a personalised religious ruling.</p>}
 </section>
 <form className="rc32-check-grid" onSubmit={e=>{e.preventDefault();if(query.trim())setResult(retrieveKnowledge(query,category==="all"?undefined:category))}}>
 <label>Search reviewed knowledge<input type="search" required maxLength={1200} value={query} onChange={e=>{setQuery(e.target.value);setResult(null)}}/></label>
 <label>Filter reviewed category<select value={category} onChange={e=>{setCategory(e.target.value as KnowledgeCategory|"all");setResult(null)}}><option value="all">All eight categories</option>{ALL_KNOWLEDGE_CATEGORIES.map(k=><option key={k} value={k}>{CATEGORY_LABELS[k]}</option>)}</select></label>
 <button type="submit" disabled={!query.trim()}>Search approved records</button><button type="button" onClick={()=>{setQuery("");setCategory("all");setResult(null)}}>Clear knowledge search</button>
 </form>
 {result&&<section aria-label="Reviewed knowledge results" aria-live="polite" aria-atomic="false"><p role="status">{result.message}</p>{result.documents.map(d=><article key={d.id}><h3 dir="auto">{d.title}</h3><p>{CATEGORY_LABELS[d.category]} · {d.provenance} · {d.language.toUpperCase()}</p><p dir="auto">{d.content}</p><p>Primary source: {d.sourceTitle}{d.sourceReference?.kind==="text"?" · "+d.sourceReference.reference:d.sourceReference?.kind==="url"?<> · <a href={d.sourceReference.url} target="_blank" rel="noopener noreferrer">Open primary source</a></>:""}</p>{d.category==="quran"&&<p>Translation details: {d.translationInfo?.translator||"Not recorded"} · Edition: {d.translationInfo?.edition||"Not recorded"} · Language: {d.translationInfo?.language||"Not recorded"}</p>}{d.category==="hadith"&&<p>Recorded authenticity grade: {d.authenticityGrade?.grade||"Not recorded"} · Grading source: {d.authenticityGrade?.source||"Not recorded"}. This display does not independently authenticate a narration.</p>}<p>Recorded reviewer: {d.approvedBy} · Approved {d.approvedAt.slice(0,10)} · Last checked {d.lastCheckedAt.slice(0,10)}</p></article>)}</section>}
 <p>No results means no reviewed matching record is available here. Check the original source or ask a qualified scholar; the editorial preparation tool does not change this library.</p></details>;
}
