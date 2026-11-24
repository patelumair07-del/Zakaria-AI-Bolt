import {useEffect,useRef,useState} from "react";
import {SURAHS} from "../zakaria-ai/quran/surahs";
import {subscribeSession} from "../features/rc35/stagingSession";
import {makeQuestion,startSession,currentIndex,answerSession,advanceSession,reviewSession,sessionStats,type PracticeMode,type PracticeScope} from "../features/rc43/practice.mjs";
export function RC43SurahPractice(){
 const [state,setState]=useState(()=>startSession("number","all"));
 const heading=useRef<HTMLHeadingElement>(null);
 const index=currentIndex(state),q=index===null?null:makeQuestion(SURAHS,state.mode,index);
 const result=state.results[state.position],stats=sessionStats(state);
 useEffect(()=>subscribeSession(()=>setState(startSession("number","all"))),[]);
 function reset(mode:PracticeMode,scope:PracticeScope){
  if(state.results.length&&!window.confirm("Replace this practice session? Answers are not saved."))return;
  setState(startSession(mode,scope));
 }
 function next(){setState(s=>advanceSession(s));heading.current?.focus()}
 function review(){setState(s=>reviewSession(s));heading.current?.focus()}
 return <details className="rc37-learning-card"><summary>Surah recognition practice · 342 exercises</summary>
 <h2>Surah number practice</h2><p>Optional metadata recognition, not a recitation, Hifz or teacher assessment. All answers remain in this page session; no score is saved or transmitted. Verse counts use existing app metadata and its numbering convention.</p>
 <fieldset className="rc32-check-grid"><legend>Practice settings</legend>
 <label>Question type<select value={state.mode} onChange={e=>reset(e.target.value as PracticeMode,state.scope)}><option value="number">Name to surah number</option><option value="name">Number to surah name</option><option value="verses">Name to verse count</option></select></label>
 <label>Surah range<select value={state.scope} onChange={e=>reset(state.mode,e.target.value as PracticeScope)}><option value="all">All 114 surahs</option><option value="first">First 30 surahs</option><option value="last">Last 30 surahs</option></select></label>
 <button type="button" onClick={()=>reset(state.mode,state.scope)}>Restart practice</button></fieldset>
 <h3 ref={heading} tabIndex={-1}>{q?(state.review?"Review ":"Question ")+(state.position+1)+" of "+stats.total:"Practice session complete"}</h3>
 <p role="status">{stats.answered} of {stats.total} attempted or skipped · {stats.correct} correct · {stats.incorrect} incorrect · {stats.skipped} skipped</p>
 {q?<><p>{q.prompt} {q.arabic&&<span lang="ar" dir="rtl">{q.arabic}</span>}</p><div className="rc32-editor-controls">{q.options.map(option=><button key={option} type="button" aria-pressed={result?.choice===option} disabled={!!result} onClick={()=>setState(s=>currentIndex(s)===q.index&&s.mode===q.mode?answerSession(s,SURAHS,option):s)}>{option}</button>)}</div>
 <p role="status">{!result?"Choose an answer or skip.":result.outcome==="correct"?"Correct reference. "+q.explanation:result.outcome==="skipped"?"Skipped. Correct answer: "+q.correct+". "+q.explanation:"Correct answer: "+q.correct+". "+q.explanation}</p>
 {result&&<p><a href={q.source} target="_blank" rel="noopener noreferrer">Open surah on Quran.com</a></p>}
 <div className="rc32-editor-controls"><button type="button" disabled={!!result} onClick={()=>setState(s=>currentIndex(s)===q.index&&s.mode===q.mode?answerSession(s,SURAHS,null):s)}>Skip question</button><button type="button" disabled={!result} onClick={next}>Next surah question</button></div></>:<><p>{stats.incorrect+stats.skipped?"Revisit incorrect and skipped questions without repeating correct ones.":"All questions in this round were answered correctly."}</p><button type="button" disabled={stats.incorrect+stats.skipped===0} onClick={review}>Review missed questions</button></>}
 </details>;
}
