
import {canonicalRecord,blankStudy,COURSE_TASKS,type CourseId,type StudyValue} from "../rc32/legacyRecords";
export type StudyChange={task:string;beforeDone:boolean;afterDone:boolean;beforeMinutes:number;afterMinutes:number};
export function reviewStudyChanges(course:CourseId,raw:string|null,draft:StudyValue):StudyChange[]{
 const key="zakaria_revision_session_v1_"+course;
 const before=raw===null?blankStudy():JSON.parse(canonicalRecord(key,JSON.parse(raw))) as StudyValue;
 const after=JSON.parse(canonicalRecord(key,draft)) as StudyValue;
 return COURSE_TASKS[course].map((task,i)=>({task,beforeDone:before.done[i],afterDone:after.done[i],beforeMinutes:before.mins[i],afterMinutes:after.mins[i]})).filter(row=>row.beforeDone!==row.afterDone||row.beforeMinutes!==row.afterMinutes);
}
