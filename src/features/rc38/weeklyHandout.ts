
import {COURSE_NAMES,COURSE_TASKS,COURSES,type CourseId} from "../rc32/legacyRecords";
export const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"] as const;
export function weeklyHandout(course:CourseId,days:readonly boolean[],minutes:number){
 if(!COURSES.includes(course)||days.length!==7||days.some(v=>typeof v!=="boolean")||![15,30,45,60].includes(minutes))throw Error("Choose valid weekly plan options.");
 return {course:COURSE_NAMES[course],tasks:COURSE_TASKS[course],days:DAYS.map((day,i)=>({day,minutes:days[i]?minutes:0})),total:days.filter(Boolean).length*minutes};
}
