// Read-only deterministic revision planning. No storage, network or teacher-assessment side effects.
const COURSE_IDS=["hifz","alim","sanatayn","naazirah","arabic"];
const MINUTES=[5,10,15,20,25,30,45,60];
// Array iteration helpers skip holes. Reject incomplete input rather than emitting NaN.
const dense=(a,max)=>Array.isArray(a)&&a.length<=max&&Array.from({length:a.length},(_,i)=>Object.hasOwn(a,i)).every(Boolean);
export function buildStudyPlan(tasks,settings){
 if(!settings||typeof settings!=="object"||!dense(settings.budgets,7)||settings.budgets.length!==7||settings.budgets.some(n=>!Number.isInteger(n)||n<0||n>180||n%5!==0)||!["balanced","course-first"].includes(settings.strategy)||!dense(settings.courses,5)||settings.courses.length<1||settings.courses.length>5||new Set(settings.courses).size!==settings.courses.length||settings.courses.some(c=>!COURSE_IDS.includes(c))||![15,30,45,60].includes(settings.block))throw Error("Choose valid study settings.");
 if(typeof settings.start!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(settings.start))throw Error("Choose a valid start date.");
 const start=new Date(settings.start+"T00:00:00Z");
 if(!Number.isFinite(start.getTime())||start.toISOString().slice(0,10)!==settings.start||settings.start<"2025-01-01"||settings.start>"2100-12-25")throw Error("Choose a valid seven-day date range.");
 if(!dense(tasks,15))throw Error("Invalid study tasks.");
 const seen=new Set();
 for(const t of tasks){
  if(!t||!COURSE_IDS.includes(t.course)||!Number.isInteger(t.index)||t.index<0||t.index>2||!MINUTES.includes(t.minutes)||typeof t.label!=="string"||!t.label.trim()||t.label.length>160||typeof t.done!=="boolean"||seen.has(t.course+":"+t.index))throw Error("Invalid or duplicate study task.");
  seen.add(t.course+":"+t.index);
 }
 const queues=settings.courses.map(course=>tasks.filter(t=>t.course===course&&!t.done).sort((a,b)=>a.index-b.index).map(t=>({...t,left:t.minutes})));
 const total=queues.flat().reduce((n,t)=>n+t.minutes,0);
 const days=[];let cursor=0;
 for(let day=0;day<7;day++){
  const date=new Date(start.getTime()+day*86400000).toISOString().slice(0,10);
  let room=settings.budgets[day];const blocks=[];
  while(room>0&&queues.some(q=>q.length)){
   let i=-1;
   if(settings.strategy==="course-first")i=queues.findIndex(q=>q.length);
   else for(let attempt=0;attempt<queues.length;attempt++){const candidate=(cursor+attempt)%queues.length;if(queues[candidate].length){i=candidate;break}}
   if(i<0)break;
   const item=queues[i][0],minutes=Math.min(room,item.left,settings.block);
   blocks.push({course:item.course,index:item.index,label:item.label,minutes,part:item.minutes-item.left+1,totalMinutes:item.minutes});
   room-=minutes;item.left-=minutes;
   if(item.left===0)queues[i].shift();
   if(settings.strategy==="balanced")cursor=(i+1)%queues.length;
  }
  days.push({date,budget:settings.budgets[day],planned:settings.budgets[day]-room,free:room,blocks});
 }
 const remaining=queues.flat().map(t=>({course:t.course,index:t.index,label:t.label,minutes:t.left}));
 const planned=days.reduce((n,d)=>n+d.planned,0);
 const courseTotals=settings.courses.map(course=>{
  const courseTasks=tasks.filter(t=>t.course===course&&!t.done);
  const totalMinutes=courseTasks.reduce((sum,t)=>sum+t.minutes,0);
  const plannedMinutes=days.flatMap(day=>day.blocks).filter(block=>block.course===course).reduce((sum,block)=>sum+block.minutes,0);
  const remainingMinutes=remaining.filter(item=>item.course===course).reduce((sum,item)=>sum+item.minutes,0);
  return {course,totalMinutes,plannedMinutes,remainingMinutes};
 });
 return {days,remaining,total,planned,unscheduled:total-planned,capacity:settings.budgets.reduce((a,b)=>a+b,0),courseTotals};
}

export function makePlanText(plan,courseLabels){
 const lines=["Zakaria AI — private seven-day revision plan","Personal planning only; not a timetable, teacher assignment or verified learning outcome.","Study records have not been modified.",""];
 for(const d of plan.days){
  lines.push(d.date+" | planned "+d.planned+" of "+d.budget+" minutes");
  for(const b of d.blocks)lines.push("  "+courseLabels[b.course]+": "+b.label+" — "+b.minutes+" min");
  if(!d.blocks.length)lines.push("  No revision blocks planned.");
 }
 lines.push("","Scheduled: "+plan.planned+" / "+plan.total+" minutes","Remaining unscheduled: "+plan.unscheduled+" minutes");
 if(Array.isArray(plan.courseTotals)){
  lines.push("","Course workload");
  for(const row of plan.courseTotals)lines.push("  "+courseLabels[row.course]+": "+row.plannedMinutes+" planned of "+row.totalMinutes+" min; "+row.remainingMinutes+" min remaining");
 }
 for(const r of plan.remaining)lines.push("  "+courseLabels[r.course]+": "+r.label+" — "+r.minutes+" min");
 return lines.join("\n");
}
