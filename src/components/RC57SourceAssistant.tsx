import {useEffect,useState} from "react";
import "./RC57SourceAssistant.css";
import {Link} from "react-router-dom";
import {SOURCE_DIRECTORY,SOURCE_REVIEW_DATE,safeSourceUrl} from "../features/rc52/websiteSources.mjs";
import {subscribeSession} from "../features/rc35/stagingSession";
import {ALL_KNOWLEDGE_CATEGORIES} from "../zakaria-ai/knowledge/retrieval";
import {CATEGORY_LABELS,type KnowledgeCategory} from "../zakaria-ai/knowledge/types";
import {runSourceAnswer} from "../features/rc57/runSourceAnswer";
import {studyDestination,answerReport,type SourceMode,type SourceAnswer} from "../features/rc57/sourceAnswer.mjs";
const modes:Record<SourceMode,{label:string;hint:string;example:string}>={
 reviewed:{label:"Reviewed Islamic knowledge",hint:"Search approved records only. If no source exists, no religious answer is generated.",example:"Prayer and worship"},
 quran:{label:"Exact Qur’an references",hint:"Use exact surah:ayah or surah:first-last references, up to six separated by commas.",example:"2:255, 1:1-7"},
 website:{label:"Zakaria website sources",hint:"Find relevant dated public website links, not live times or announcements.",example:"Where is the Salaat timetable?"},
 study:{label:"Personal learning tools",hint:"Find an existing learning or revision tool. No personal progress is changed.",example:"Plan my Hifz revision"}
};
export function RC57SourceAssistant(){
 const [mode,setMode]=useState<SourceMode>("reviewed"),[query,setQuery]=useState(""),[category,setCategory]=useState<KnowledgeCategory|"all">("all"),[result,setResult]=useState<SourceAnswer|null>(null),[report,setReport]=useState(false);
 const clear=()=>{setQuery("");setResult(null);setReport(false)};
 useEffect(()=>subscribeSession(()=>{setMode("reviewed");setCategory("all");clear()}),[]);
 const run=(value:string)=>{setResult(runSourceAnswer(mode,value,category));setReport(false)};
 return <details className="rc53-local-guide rc57-source-assistant"><summary><strong>Source-first assistant · private offline mode</strong></summary>
 <p>Choose what you need. This tool never sends questions to a model, includes no private drafts or chat history and does not provide religious rulings. It is separate from the AI chat below.</p>
 <form onSubmit={e=>{e.preventDefault();run(query)}}>
 <label htmlFor="rc57-mode">Source task</label><select id="rc57-mode" value={mode} onChange={e=>{setMode(e.target.value as SourceMode);clear()}}>{(Object.keys(modes) as SourceMode[]).map(k=><option key={k} value={k}>{modes[k].label}</option>)}</select>
 {mode==="reviewed"&&<><label htmlFor="rc57-category">Reviewed knowledge category</label><select id="rc57-category" value={category} onChange={e=>{setCategory(e.target.value as KnowledgeCategory|"all");setResult(null);setReport(false)}}><option value="all">All categories</option>{ALL_KNOWLEDGE_CATEGORIES.map(k=><option key={k} value={k}>{CATEGORY_LABELS[k]}</option>)}</select></>}
 <p id="rc57-hint">{modes[mode].hint}</p>
 <label htmlFor="rc57-query">Private source question or reference</label><input id="rc57-query" dir="auto" autoComplete="off" aria-describedby="rc57-hint" type="search" maxLength={mode==="website"?500:1200} value={query} placeholder={modes[mode].example} onChange={e=>{setQuery(e.target.value);setResult(null);setReport(false)}}/>
 <button type="submit" disabled={!query.trim()}>Find source evidence</button><button type="button" onClick={()=>{const v=modes[mode].example;setQuery(v);run(v)}}>Try example</button>
 <button type="button" onClick={clear}>Clear source assistant</button></form>
 {result&&<section aria-label="Source-first evidence" className="rc53-guide-result"><p role="status">{result.message}</p>
 {result.records.map(r=><article key={r.id}><h3 dir="auto">{r.title}</h3><p>{CATEGORY_LABELS[r.category]} · {r.provenance}</p><p dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{r.content}</p><p>Source: {r.sourceTitle}</p><p style={{overflowWrap:"anywhere"}}>Reference (plain text): {r.reference}</p><p>Recorded reviewer: {r.reviewer}</p></article>)}
 {result.references.length>0&&<ul>{result.references.map(r=><li key={r.label}><a href={r.url} target="_blank" rel="noopener noreferrer">Open Qur’an reference {r.label}</a> · Navigation only</li>)}</ul>}
 {result.websiteIds.length>0&&<><ul>{result.websiteIds.map(id=>{const s=SOURCE_DIRECTORY.find(x=>x.id===id);return s&&safeSourceUrl(s.url)?<li key={id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a><p>{s.description}</p></li>:null})}</ul><p>Directory review date: {SOURCE_REVIEW_DATE}. Confirm current information directly.</p></>}
 {result.studyIds.length>0&&<ul>{result.studyIds.map(id=>{const s=studyDestination(id);return s?<li key={id}><Link to={s.path}>{s.label}</Link></li>:null})}</ul>}
 {result.mode==="reviewed"&&result.status!=="found"&&<p><Link to="/source-review">Review source evidence</Link> · <Link to="/scholar">Prepare a scholar question</Link></p>}
 {result.status!=="invalid"&&<button type="button" onClick={()=>setReport(v=>!v)}>{report?"Hide source report":"Prepare private source report"}</button>}
 {report&&<label>Source report (plaintext; copy manually)<textarea readOnly rows={8} value={answerReport(result,SOURCE_DIRECTORY)}/></label>}
 </section>}
 </details>;
}
