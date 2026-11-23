import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {readTodaySnapshot,type TodaySnapshot} from '../features/rc32/todaySnapshot';
function snapshot():TodaySnapshot {
 try{return readTodaySnapshot(window.localStorage)}
 catch{return {available:false,courses:[],dawah:null,invalidKeys:[],completed:0,total:0}}
}
export function RC32TodayOverview(){
 const [state,setState]=useState<TodaySnapshot>(snapshot);
 useEffect(()=>{
  const refresh=()=>setState(snapshot());
  const storage=(e:StorageEvent)=>{if(e.key===null||e.key==='zakaria_dawah_prep_v1'||e.key?.startsWith('zakaria_revision_session_v1_'))refresh()};
  const visibility=()=>{if(document.visibilityState==='visible')refresh()};
  window.addEventListener('storage',storage);document.addEventListener('visibilitychange',visibility);
  return()=>{window.removeEventListener('storage',storage);document.removeEventListener('visibilitychange',visibility)};
 },[]);
 return <section className="rc32-tool" aria-labelledby="rc32-today-title">
  <p className="rc32-eyebrow">PERSONAL · ON THIS BROWSER ONLY</p>
  <h1 id="rc32-today-title">Your learning today</h1>
  <p>Read-only progress from existing RC31 study and Dawah keys. This is not evidence of religious attainment or a teacher assessment.</p>
  <button type="button" onClick={()=>setState(snapshot())}>Refresh saved progress</button>
  {!state.available?<p role="alert">Local browser storage is unavailable. No saved data has been changed.</p>:<>
    <div className="rc32-stats"><p><strong>{state.courses.length}</strong> saved courses</p><p><strong>{state.completed} / {state.total}</strong> saved task checkmarks</p><p><strong>{state.dawah?state.dawah.completed+' / 18':'—'}</strong> Dawah preparation checks</p></div>
    {state.invalidKeys.length>0&&<p role="alert">Some saved records were unreadable; they were left untouched. Use your existing encrypted backups.</p>}
    {state.courses.length===0?<p>No compatible course sessions are saved on this website origin. Downloaded HTML files and hosted websites do not share localStorage automatically.</p>:<div className="rc32-courses">{state.courses.map(item=><article key={item.id}><h2>{item.label}</h2><progress max={3} value={item.completed} aria-label={item.label+' saved checklist progress'}/><p>{item.nextTask}</p><small>{item.plannedMinutes} planned minutes, not verified practice</small></article>)}</div>}
  </>}
  <p><Link to="/revision">Plan personal revision</Link></p>
 </section>;
}
