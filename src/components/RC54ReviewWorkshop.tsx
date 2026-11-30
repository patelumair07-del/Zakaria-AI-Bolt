import {useEffect,useRef,useState} from "react";
import {SURAHS,getSurahMeta} from "../zakaria-ai/quran/surahs";
import {type CourseId} from "../features/rc32/legacyRecords";
import {STAGES,MARKS,MARK_LABELS,hifzRound,courseRound,initialMarks,updateMark,reviewSummary,reviewText,nextFocus,reviewPage,type Stage,type ReviewRound,type ReviewMark} from "../features/rc54/reviewSession";
import {subscribeSession} from "../features/rc35/stagingSession";
import type {ReviewEntry} from "../features/rc55/portfolio.mjs";
import {resolveReviewRound} from "../features/rc55/resolveRound";
const PAGE_SIZE=6;
export function RC54ReviewWorkshop({course,onCapture,restore}:{course:CourseId;onCapture?:(entry:ReviewEntry)=>string;restore?:ReviewEntry|null}){
 const [surah,setSurah]=useState("1"),[start,setStart]=useState("1"),[end,setEnd]=useState("7"),[stage,setStage]=useState<Stage>("Sabaq");
 const [round,setRound]=useState<ReviewRound|null>(null),[marks,setMarks]=useState<ReviewMark[]>([]),[page,setPage]=useState(0),[notice,setNotice]=useState(""),[showReport,setShowReport]=useState(false);
 const [focusIndex,setFocusIndex]=useState<number|null>(null),[lastFocus,setLastFocus]=useState(-1);
 const panel=useRef<HTMLDetailsElement>(null);
 const clear=()=>{setFocusIndex(null);setLastFocus(-1);setRound(null);setMarks([]);setPage(0);setNotice("");setShowReport(false)};
 useEffect(()=>subscribeSession(()=>{clear();setSurah("1");setStart("1");setEnd("7");setStage("Sabaq")}),[]);
 useEffect(()=>{if(!restore||restore.target.course!==course)return;const t=restore.target;if(t.course==="hifz"){setSurah(String(t.surah));setStart(String(t.start));setEnd(String(t.end));setStage(t.stage)}setRound(resolveReviewRound(t));setMarks([...restore.marks]);setPage(0);setLastFocus(-1);setFocusIndex(null);setShowReport(false);setNotice("Portfolio snapshot opened as a temporary review round.");if(panel.current){panel.current.open=true;panel.current.querySelector("summary")?.focus()}},[restore,course]);
 const hasMarks=marks.some(m=>m!=="unreviewed");
 useEffect(()=>{if(!hasMarks)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[hasMarks]);
 useEffect(()=>{if(focusIndex===null)return;panel.current?.querySelector<HTMLSelectElement>('[data-review-index="'+focusIndex+'"]')?.focus();setFocusIndex(null)},[focusIndex,page]);
 function jump(index:number){if(!round)return;setPage(reviewPage(index,round.items.length,PAGE_SIZE));setLastFocus(index);setFocusIndex(index)}
 function begin(){
  try{const next=course==="hifz"?hifzRound(surah,start,end,stage):courseRound(course);setRound(next);setMarks(initialMarks(next.items.length));setPage(0);setShowReport(false);setNotice("Personal review round ready. Nothing has been saved.")}
  catch(e){setNotice(e instanceof Error?e.message:"Unable to begin review.")}
 }
 const summary=round?reviewSummary(marks):null;
 const pages=round?Math.ceil(round.items.length/PAGE_SIZE):1;
 return <details ref={panel} className="rc37-learning-card rc54-workshop"><summary><strong>{course==="hifz"?"Hifz ayah-by-ayah review workshop":"Madrasah lesson reflection workshop"}</strong></summary>
 <p>Record what you personally noticed during practice. No audio analysis, recitation grading or teacher approval. This round is temporary, separate from saved checklists and encrypted backups; switching courses, leaving the page or changing account sessions clears it. Copy your reflection or add a snapshot to the temporary portfolio before leaving. A browser close/reload warning is shown after marking an item.</p>
 {!round?<>{course==="hifz"&&<fieldset className="rc54-settings"><legend>Choose your review portion</legend><label>Review category<select value={stage} onChange={e=>setStage(e.target.value as Stage)}>{STAGES.map(s=><option key={s}>{s}</option>)}</select></label><label>Review surah<select value={surah} onChange={e=>{setSurah(e.target.value);setStart("1");setEnd("1")}}>{SURAHS.map(s=><option key={s.number} value={s.number}>{s.number}. {s.englishName}</option>)}</select></label><label>Review first ayah<input type="number" min={1} max={getSurahMeta(Number(surah))?.numberOfAyahs??1} value={start} onChange={e=>setStart(e.target.value)}/></label><label>Review last ayah<input type="number" min={1} max={getSurahMeta(Number(surah))?.numberOfAyahs??1} value={end} onChange={e=>setEnd(e.target.value)}/></label></fieldset>}<button type="button" onClick={begin}>Start personal review round</button></>:<>
 <h4>{round.title}</h4>{round.reference&&<p><a href={round.reference} target="_blank" rel="noopener noreferrer">Open review portion reference</a> · Confirm numbering and recitation with your teacher.</p>}
 <p role="status">{summary?.reviewed} of {summary?.total} reviewed (self-reported)</p>
 <progress max={summary?.total} value={summary?.reviewed} aria-label="Personal review coverage"/>
 <div className="rc54-review-rows">{round.items.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE).map((item,i)=>{const index=page*PAGE_SIZE+i;return <label key={index}><span>{course==="hifz"?"Ayah ":""}{item}</span><select data-review-index={index} aria-label={"Review outcome for "+item} value={marks[index]} onChange={e=>{setMarks(previous=>updateMark(previous,index,e.target.value as ReviewMark));setShowReport(false)}}>{MARKS.map(m=><option key={m} value={m}>{MARK_LABELS[m]}</option>)}</select></label>})}</div>
 <div className="rc54-page-controls"><button type="button" disabled={page===0} onClick={()=>setPage(p=>Math.max(0,p-1))}>Previous review page</button><span>Page {page+1} of {pages}</span><button type="button" disabled={page+1===pages} onClick={()=>setPage(p=>Math.min(pages-1,p+1))}>Next review page</button></div>
 <h4>Personal follow-up</h4><button type="button" disabled={!summary?.priority.length} onClick={()=>{const index=nextFocus(marks,lastFocus);if(index!==null)jump(index)}}>Go to next follow-up</button><dl className="rc54-counts">{MARKS.map(m=><div key={m}><dt>{MARK_LABELS[m]}</dt><dd>{summary?.counts[m]}</dd></div>)}</dl>
 {summary&&summary.priority.length>0?<ol className="rc54-priority">{summary.priority.map(i=><li key={i}><button type="button" className="rc54-focus-link" onClick={()=>jump(i)}>{round.items[i]} — {MARK_LABELS[marks[i]]}</button></li>)}</ol>:<p>No follow-up flagged in this round. Continue your teacher's revision plan.</p>}
 <p>Teacher questions first, then repetition, prompted recall and unreviewed items. These are planning suggestions, not mastery grades.</p>
 {onCapture&&<button type="button" onClick={()=>{try{const target=course==="hifz"?{course,surah:Number(surah),start:Number(start),end:Number(end),stage} as const:{course};setNotice(onCapture({target,marks:[...marks]}))}catch(e){setNotice(e instanceof Error?e.message:"Portfolio capture blocked.")}}}>Add review to portfolio</button>}
 <div className="rc54-page-controls"><button type="button" onClick={()=>setShowReport(v=>!v)}>{showReport?"Hide personal reflection":"Prepare personal reflection"}</button><button type="button" onClick={()=>{if(!marks.some(m=>m!=="unreviewed")||window.confirm("Clear this temporary review round? Saved study records will not change."))clear()}}>Clear review round</button></div>
 {showReport&&<label className="rc54-report">Personal reflection text (copy manually)<textarea readOnly rows={7} value={reviewText(round,marks)}/></label>}
 </>}
 <p role="status">{notice}</p></details>
}
