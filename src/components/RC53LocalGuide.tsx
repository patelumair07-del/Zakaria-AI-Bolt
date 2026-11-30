import {useState,useEffect} from "react";
import {guide,type GuideResult} from "../features/rc53/localGuide.mjs";
import {SOURCE_DIRECTORY,SOURCE_REVIEW_DATE,safeSourceUrl} from "../features/rc52/websiteSources.mjs";
import {subscribeSession} from "../features/rc35/stagingSession";
const prompts=["Where is the Salaat timetable?","Hifz and Madrasah admissions","Sanatayn classes","Contact Zakaria"];
export function RC53LocalGuide(){
 const [question,setQuestion]=useState(""),[result,setResult]=useState<GuideResult|null>(null);
 const clear=()=>{setQuestion("");setResult(null)};
 useEffect(()=>subscribeSession(()=>{setQuestion("");setResult(null)}),[]);
 const run=(value:string)=>{setResult(guide(value));setQuestion("")};
 return <details className="rc53-local-guide"><summary>Find Zakaria website information · offline</summary>
 <p>Search public Zakaria website links without sending a question to an AI provider. English and selected Arabic/Urdu keywords are supported. No personal details are needed. Sources are a dated directory, not a live service.</p>
 <div className="rc53-guide-prompts">{prompts.map(p=><button type="button" key={p} onClick={()=>run(p)}>{p}</button>)}</div>
 <form onSubmit={e=>{e.preventDefault();run(question)}}><label htmlFor="rc53-guide-query">Website question</label><input id="rc53-guide-query" dir="auto" autoComplete="off" type="search" maxLength={500} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="e.g. Where are the Hifz classes?"/><button type="submit" disabled={!question.trim()}>Find website sources</button></form>
 {result&&<section aria-label="Website guide result" className="rc53-guide-result"><p role="status">{result.message}</p><ul>{result.ids.map(id=>{const source=SOURCE_DIRECTORY.find(s=>s.id===id);return source&&safeSourceUrl(source.url)?<li key={id}><strong>{source.title}</strong><p>{source.description}</p><a href={source.url} target="_blank" rel="noopener noreferrer">Open website: {source.title}</a></li>:null})}</ul><p>Directory review date: {SOURCE_REVIEW_DATE}. Links may change.</p><button type="button" onClick={clear}>Clear website guide</button></section>}
 </details>
}
