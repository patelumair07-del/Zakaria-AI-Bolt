import {useState,type ChangeEvent} from 'react';
import {useSearchParams} from 'react-router-dom';
import {RC45StudyStudio} from './RC45StudyStudio';
import {RC38WeeklyHandout} from './RC38WeeklyHandout';
import {Link} from 'react-router-dom';
import {COURSE_NAMES,localDateString,makeRevisionCalendar,normaliseRevisionCourse,type CourseName} from '../features/rc32/revisionCalendar';
export function RC32RevisionPlanner(){
 const [params]=useSearchParams();
 const [course,setCourse]=useState<CourseName>(()=>normaliseRevisionCourse(params.get('course'))),[date,setDate]=useState(localDateString);
 const [time,setTime]=useState('18:00'),[minutes,setMinutes]=useState(30),[sessions,setSessions]=useState(1);
 const [status,setStatus]=useState('No data is saved or synced automatically.');
 const download=()=>{
  try{
   const text=makeRevisionCalendar({course,date,time,minutes,sessions});
   const url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
   const link=document.createElement('a');link.href=url;link.download='zakaria-personal-revision.ics';document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1500);
   setStatus('Personal calendar downloaded. Verify the times in your calendar app.');
  }catch(e){setStatus(e instanceof Error?e.message:'Export failed. No saved data was changed.')}
 };
 return <section className="rc32-tool" aria-labelledby="rc32-revision-title"><p className="rc32-eyebrow">PERSONAL · INDEPENDENT PREVIEW</p><h1 id="rc32-revision-title">Revision calendar</h1>
 <p>Create an optional personal Hifz, Naazirah, Alimiyyah, Sanatayn or Arabic calendar. These are not official Zakaria Masjid class times.</p>
 <div className="rc32-fields">
 <label>Course<select value={course} onChange={(e:ChangeEvent<HTMLSelectElement>)=>setCourse(e.target.value as CourseName)}>{Object.entries(COURSE_NAMES).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
 <label>First session<input type="date" min={localDateString()} max="2100-12-31" value={date} onChange={(e:ChangeEvent<HTMLInputElement>)=>setDate(e.target.value)}/></label>
 <label>Time (local)<input type="time" value={time} onChange={(e:ChangeEvent<HTMLInputElement>)=>setTime(e.target.value)}/></label>
 <label>Minutes<select value={minutes} onChange={(e:ChangeEvent<HTMLSelectElement>)=>setMinutes(Number(e.target.value))}>{[15,30,45,60].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
 <label>Number of weekly occurrences<select value={sessions} onChange={(e:ChangeEvent<HTMLSelectElement>)=>setSessions(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
 </div><button type="button" onClick={download}>Download personal calendar (.ics)</button><p role="status">{status}</p>
 <RC45StudyStudio/><RC38WeeklyHandout/><p><Link to="/today">Return to Today overview</Link></p></section>;
}
