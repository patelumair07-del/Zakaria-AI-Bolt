import {COURSES,COURSE_NAMES,COURSE_TASKS,readLegacy,blankStudy,type StudyValue,type CourseId} from "../rc32/legacyRecords";
import type {StudyTask} from "./studyPlan.mjs";
export function readStudyInputs(store:Pick<Storage,"getItem">){
 const tasks:StudyTask[]=[],present:CourseId[]=[],missing:CourseId[]=[],blocked:CourseId[]=[],baseline:Partial<Record<CourseId,string|null>>={};
 for(const course of COURSES){
  const record=readLegacy<StudyValue>(store,"zakaria_revision_session_v1_"+course,blankStudy);
  if(record.blocked){blocked.push(course);continue}
  baseline[course]=record.raw;
  if(record.raw===null){missing.push(course);continue}
  present.push(course);
  COURSE_TASKS[course].forEach((label,index)=>tasks.push({course,index,label,done:record.value.done[index],minutes:record.value.mins[index]}));
 }
 return {tasks,present,missing,blocked,baseline};
}
export function studyInputsUnchanged(store:Pick<Storage,"getItem">,baseline:Partial<Record<CourseId,string|null>>,courses:CourseId[]){
 try{return courses.every(course=>Object.prototype.hasOwnProperty.call(baseline,course)&&store.getItem("zakaria_revision_session_v1_"+course)===baseline[course])}catch{return false}
}
export const studyCourseLabels=COURSE_NAMES;
