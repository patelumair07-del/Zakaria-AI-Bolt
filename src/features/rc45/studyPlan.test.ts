import {describe,it,expect} from "vitest";
import {COURSES,COURSE_NAMES,COURSE_TASKS,MINUTES} from "../rc32/legacyRecords";
import {buildStudyPlan,makePlanText,type StudyTask,type StudySettings} from "./studyPlan.mjs";
import {readStudyInputs,studyInputsUnchanged} from "./studyInputs";
const tasks:StudyTask[]=COURSES.flatMap((course,i)=>COURSE_TASKS[course].map((label,index)=>({course,index,label,done:(i+index)%7===0,minutes:MINUTES[(i*3+index)%MINUTES.length]})));
const base:StudySettings={start:"2026-11-24",budgets:[30,30,30,30,30,0,0],strategy:"balanced",courses:COURSES,block:15};
describe("RC45 adaptive planning",()=>{
 it.each(Array.from({length:31},(_,i)=>i+1))("preserves exact workload for course mask %i",mask=>{
  const courses=COURSES.filter((_,i)=>mask&(1<<i));
  for(const strategy of ["balanced","course-first"] as const)for(const block of [15,30,45,60])for(const budget of [0,5,15,30,60,180]){
   const input={...base,courses,strategy,block,budgets:[budget,0,budget,5,budget,0,budget]},before=JSON.stringify(tasks);
   const p=buildStudyPlan(tasks,input);
   expect(p.planned).toBe(Math.min(p.total,p.capacity));expect(p.planned+p.unscheduled).toBe(p.total);
   for(const d of p.days){expect(d.planned+d.free).toBe(d.budget);expect(d.blocks.every(b=>b.minutes<=block&&b.minutes%5===0)).toBe(true)}
   for(const t of tasks){const scheduled=p.days.flatMap(d=>d.blocks).filter(b=>b.course===t.course&&b.index===t.index).reduce((s,b)=>s+b.minutes,0);const remaining=p.remaining.filter(r=>r.course===t.course&&r.index===t.index).reduce((s,r)=>s+r.minutes,0);expect(scheduled+remaining).toBe(courses.includes(t.course)&&!t.done?t.minutes:0)}
   expect(JSON.stringify(tasks)).toBe(before);
  }
 });
 it("rejects malformed dates and budgets",()=>{for(const start of ["2026-02-30","2100-12-26","bad"])expect(()=>buildStudyPlan(tasks,{...base,start})).toThrow();expect(()=>buildStudyPlan(tasks,{...base,budgets:[1,2]})).toThrow()});
 it("excludes absent and damaged records and detects changes",()=>{const key="zakaria_revision_session_v1_hifz";let raw=JSON.stringify({version:1,done:[false,true,false],mins:[15,20,25]});const storage={getItem:(k:string)=>k===key?raw:k.endsWith("_alim")?"corrupt":null};const s=readStudyInputs(storage);expect(s.present).toEqual(["hifz"]);expect(s.blocked).toEqual(["alim"]);expect(s.missing).toHaveLength(3);expect(studyInputsUnchanged(storage,s.baseline,["hifz"])).toBe(true);raw="changed";expect(studyInputsUnchanged(storage,s.baseline,["hifz"])).toBe(false)});
 it("exports a bounded text preview without attainment claims",()=>expect(makePlanText(buildStudyPlan(tasks,base),COURSE_NAMES)).toContain("Study records have not been modified."));
});
