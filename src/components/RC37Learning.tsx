import {useState} from "react";
import {Link} from "react-router-dom";
import {DUAS,REFLECTIONS,CATEGORIES,DUA_PREF_KEY,filterDuas,dayIndex,readDuaPreferences,quranSourceValid,HADITH_STEPS,changeCounter} from "../features/rc37/learning";
import {draftExport} from "../features/rc32/legacyRecords";
const Source=({url,label}:{url:string;label:string})=><a href={url} target="_blank" rel="noopener noreferrer">{label}</a>;
function prefs(){try{return readDuaPreferences(window.localStorage.getItem(DUA_PREF_KEY))}catch{return readDuaPreferences("invalid")}}
function Duas(){
 const [old]=useState(prefs),[favorites,setFavorites]=useState(old.favorites),[translit,setTranslit]=useState(old.transliteration),[query,setQuery]=useState(""),[category,setCategory]=useState("all"),[only,setOnly]=useState(false),[limit,setLimit]=useState(8);
 const results=filterDuas(query,category,favorites,only);
 return <><h1>Qur’anic duas</h1><p>{DUAS.length} supplications recovered from RC23. Meanings are explanatory renderings, not certified translations. Check the linked source. No prescribed counts or promised rewards.</p>
 {old.warning&&<p role="alert">{old.warning}</p>}<p>Existing favourites are read without rewriting them. Changes are session-only and excluded from encrypted backups.</p>
 <fieldset className="rc32-check-grid"><legend>Find supplications</legend><label>Search duas<input type="search" maxLength={100} value={query} onChange={e=>{setQuery(e.target.value);setLimit(8)}}/></label>
 <label>Category<select value={category} onChange={e=>{setCategory(e.target.value);setLimit(8)}}><option value="all">All categories</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
 <label><input type="checkbox" checked={only} onChange={e=>{setOnly(e.target.checked);setLimit(8)}}/> Session favourites only</label><label><input type="checkbox" checked={translit} onChange={e=>setTranslit(e.target.checked)}/> Show transliteration</label></fieldset>
 <p role="status">{results.length} matching duas</p>{results.slice(0,limit).map(d=><article className="rc37-learning-card" key={d.id}><h2>{d.title}</h2><p lang="ar" dir="rtl" className="rc37-arabic">{d.arabic}</p>{translit&&<p>{d.transliteration}</p>}<p><strong>Meaning:</strong> {d.meaning}</p><p>{d.context}</p>{quranSourceValid(d.source)&&<p><Source url={d.source} label={d.reference}/></p>}
 <button type="button" aria-pressed={favorites.includes(d.id)} onClick={()=>setFavorites(v=>v.includes(d.id)?v.filter(id=>id!==d.id):[...v,d.id])}>{favorites.includes(d.id)?"Remove from session favourites":"Add to session favourites"}</button></article>)}{results.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+8)}>Show 8 more</button>}</>;
}
function Daily(){
 const [initial]=useState(()=>dayIndex(new Date(),REFLECTIONS.length)),[index,setIndex]=useState(initial),[note,setNote]=useState("");
 const d=REFLECTIONS[index];
 return <><h1>Daily Deen reflection</h1><p>Recovered educational reflections, rotated by UK calendar date. References are inherited from RC23, not live-verified or independently reviewed.</p>
 <article className="rc37-learning-card"><h2>Qur’an reflection</h2><p>{d.quran.meaning}</p><p>{d.quran.explanation}</p>{quranSourceValid(d.quran.source)&&<Source url={d.quran.source} label={d.quran.reference}/>}</article>
 <article className="rc37-learning-card"><h2>Hadith study prompt</h2><p>Read the original narration and discuss it with a qualified teacher.</p><Source url={d.hadith.source} label={d.hadith.reference}/><p>Recovered reference, not a fresh authenticity check.</p></article>
 <p role="status">Reflection {index+1} of {REFLECTIONS.length}</p><div className="rc32-editor-controls"><button type="button" onClick={()=>setIndex(i=>(i+REFLECTIONS.length-1)%REFLECTIONS.length)}>Previous reflection</button><button type="button" onClick={()=>setIndex(i=>(i+1)%REFLECTIONS.length)}>Next reflection</button><button type="button" onClick={()=>setIndex(initial)}>Today’s reflection</button></div>
 <label className="rc32-vertical-label">Private reflection note<textarea rows={4} maxLength={1500} value={note} onChange={e=>setNote(e.target.value)}/></label><p>Session only. Avoid identifying details. Nothing is saved or transmitted.</p><button type="button" onClick={()=>setNote("")}>Clear reflection note</button></>;
}
function Hadith(){
 const [checks,setChecks]=useState(HADITH_STEPS.map(()=>false)),[reference,setReference]=useState("");
 return <><h1>Hadith study guide</h1><p>Investigate narrations before sharing. The app does not retrieve, grade or authenticate hadith.</p><label>Reference to investigate<input value={reference} maxLength={300} onChange={e=>{setReference(e.target.value);setChecks(HADITH_STEPS.map(()=>false))}}/></label>
 <fieldset className="rc32-check-grid"><legend>Personal study checklist</legend>{HADITH_STEPS.map((s,i)=><label key={s}><input type="checkbox" checked={checks[i]} onChange={e=>setChecks(v=>v.map((x,j)=>i===j?e.target.checked:x))}/>{s}</label>)}</fieldset><p role="status">{checks.filter(Boolean).length} of 4 study steps checked — not an authenticity grade.</p><p><Source url="https://sunnah.com/" label="Browse Sunnah.com collections"/> · <Link to="/scholar">Prepare a scholar question</Link></p><button type="button" onClick={()=>{setChecks(HADITH_STEPS.map(()=>false));setReference("")}}>Reset study checklist</button></>;
}
function Deen(){
 const [count,setCount]=useState(0),[phrase,setPhrase]=useState("SubhanAllah"),[note,setNote]=useState("");
 return <><h1>Personal Deen tools</h1><p>Optional session counter and intention note; not prescribed targets, proof of worship or a measure of faith. No persistence or cloud sync.</p><fieldset className="rc32-check-grid"><legend>Dhikr counter</legend><label>Remembrance<select value={phrase} onChange={e=>{if(count&&!window.confirm("Change phrase and reset this session counter?"))return;setPhrase(e.target.value);setCount(0)}}>{["SubhanAllah","Alhamdulillah","Allahu Akbar","Astaghfirullah"].map(s=><option key={s}>{s}</option>)}</select></label>
 <p className="rc37-counter" role="status" aria-label="Session count">{count}</p><div className="rc32-editor-controls"><button type="button" disabled={count===99999} onClick={()=>setCount(v=>changeCounter(v,1))}>Count +1</button><button type="button" disabled={!count} onClick={()=>setCount(v=>changeCounter(v,-1))}>Undo count</button><button type="button" onClick={()=>{if(!count||window.confirm("Reset this session counter?"))setCount(0)}}>Reset counter</button></div></fieldset><label className="rc32-vertical-label">Personal intention<textarea rows={3} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label><button type="button" onClick={()=>setNote("")}>Clear intention</button></>;
}
function Journey(){
 const [goal,setGoal]=useState(""),[minutes,setMinutes]=useState("15"),[status,setStatus]=useState("");
 return <><h1>My learning journey</h1><p>Plan a personal study session, not an official curriculum or attendance record.</p><fieldset className="rc32-check-grid"><legend>Session plan</legend><label>Learning goal<textarea rows={3} maxLength={500} value={goal} onChange={e=>setGoal(e.target.value)}/></label><label>Planned minutes<select value={minutes} onChange={e=>setMinutes(e.target.value)}>{[5,10,15,20,30,45,60].map(v=><option key={v}>{v}</option>)}</select></label><button disabled={!goal.trim()} type="button" onClick={()=>{try{draftExport("zakaria-private-study-plan.txt","Personal study plan — not teacher assessed\n"+goal.trim()+"\nPlanned minutes: "+minutes);setStatus("Plan exported locally.")}catch{setStatus("Export unavailable.")}}}>Export session plan</button></fieldset><p role="status">{status}</p><p><Link to="/learning-goals">Saved course revision</Link> · <Link to="/revision">Calendar planner</Link></p></>;
}
function Start(){
 const [goal,setGoal]=useState("learn");
 const paths:Record<string,[string,string][]>= {learn:[["/daily-deen","Daily reflection"],["/explore","Explore learning"],["/duas","Duas"]],study:[["/learning-goals","Student study hub"],["/journey","Personal learning journey"]],sources:[["/quran-references","Qur’an reference finder"],["/hadith-guide","Hadith guide"],["/source-review","Source review"]],local:[["/jamaat","Jamaat source information"],["/legacy-fallback?route=updates","Original community directory"]]};
 return <><h1>Start here</h1><p>Choose a purpose. Suggestions are session-only and do not imply course availability or mosque approval.</p><label>What would you like to do?<select value={goal} onChange={e=>setGoal(e.target.value)}><option value="learn">Explore Islamic learning</option><option value="study">Organise study</option><option value="sources">Check sources</option><option value="local">Find local information</option></select></label><ul>{paths[goal].map(([url,label])=><li key={url}><Link to={url}>{label}</Link></li>)}</ul></>;
}
export const RC37_ROUTES=["daily-deen","duas","hadith-guide","deen-tools","journey","start-here"] as const;
export type LearningRoute=typeof RC37_ROUTES[number];
export function RC37Learning({route}:{route:LearningRoute}){
 return <section className="rc32-tool rc32-editor"><p className="rc32-eyebrow">INDEPENDENT LEARNING · NATIVE CANDIDATE</p>{route==="duas"?<Duas/>:route==="daily-deen"?<Daily/>:route==="hadith-guide"?<Hadith/>:route==="deen-tools"?<Deen/>:route==="journey"?<Journey/>:<Start/>}<p><Link to={"/legacy-fallback?route="+route}>Original preserved route</Link> · <Link to="/">Home</Link></p></section>;
}
