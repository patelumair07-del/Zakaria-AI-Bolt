
import {COURSE_TASKS,canonicalRecord,blankStudy,type StudyValue,type CourseId} from "../rc32/legacyRecords";
export function compareStudyConflict(course:CourseId,baseline:string|null,latest:string|null,draft:StudyValue){
 const key="zakaria_revision_session_v1_"+course;
 const parse=(raw:string|null):StudyValue=>{if(raw===null)return blankStudy();if(raw.length>1024)throw Error("Oversized saved study record.");return JSON.parse(canonicalRecord(key,JSON.parse(raw)))};
 const old=parse(baseline),saved=parse(latest),candidate:StudyValue=JSON.parse(canonicalRecord(key,draft));
 return COURSE_TASKS[course].map((task,i)=>{
  const base={done:old.done[i],minutes:old.mins[i]},current={done:saved.done[i],minutes:saved.mins[i]},local={done:candidate.done[i],minutes:candidate.mins[i]};
  return {task,base,current,local,changedSaved:base.done!==current.done||base.minutes!==current.minutes,changedDraft:base.done!==local.done||base.minutes!==local.minutes};
 });
}
