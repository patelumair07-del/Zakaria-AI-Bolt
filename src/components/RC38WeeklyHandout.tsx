
import {useState} from "react";
import {COURSES,COURSE_NAMES,type CourseId} from "../features/rc32/legacyRecords";
import {DAYS,weeklyHandout} from "../features/rc38/weeklyHandout";
export function RC38WeeklyHandout(){
 const [course,setCourse]=useState<CourseId>("hifz"),[days,setDays]=useState([true,false,true,false,true,false,false]),[minutes,setMinutes]=useState(30),[ready,setReady]=useState(false);
 const plan=weeklyHandout(course,days,minutes);
 return <section className="rc38-weekly"><h2>Printable weekly study handout</h2><p>Choose your own learning schedule without signing in. Nothing is saved or transmitted. No names, grades or official class times are included.</p>
 <fieldset className="rc32-check-grid rc38-handout-controls"><legend>Weekly plan options</legend><label>Handout course<select value={course} onChange={e=>{setCourse(e.target.value as CourseId);setReady(false)}}>{COURSES.map(id=><option key={id} value={id}>{COURSE_NAMES[id]}</option>)}</select></label><label>Minutes per planned day<select value={minutes} onChange={e=>{setMinutes(Number(e.target.value));setReady(false)}}>{[15,30,45,60].map(n=><option key={n}>{n}</option>)}</select></label>{DAYS.map((day,i)=><label key={day}><input type="checkbox" checked={days[i]} onChange={e=>{setDays(v=>v.map((x,j)=>i===j?e.target.checked:x));setReady(false)}}/>{day}</label>)}<button type="button" disabled={!plan.total} onClick={()=>setReady(true)}>Preview weekly handout</button></fieldset>
 {ready&&<section className="rc38-handout" aria-labelledby="weekly-print-title"><h2 id="weekly-print-title">{plan.course} — personal weekly study plan</h2><p>Self-selected plan, not a teacher assignment or assessment.</p><table><caption>Seven-day study plan</caption><thead><tr><th scope="col">Day</th><th scope="col">Planned minutes</th><th scope="col">Personal notes</th></tr></thead><tbody>{plan.days.map(d=><tr key={d.day}><th scope="row">{d.day}</th><td>{d.minutes||"Rest / flexible"}</td><td>________________</td></tr>)}</tbody></table><p>Total planned time: {plan.total} minutes</p><h3>Suggested personal tasks</h3><ul>{plan.tasks.map(t=><li key={t}>{t}</li>)}</ul><button className="rc38-no-print" type="button" onClick={()=>window.print()}>Print weekly handout</button></section>}
 </section>;
}
