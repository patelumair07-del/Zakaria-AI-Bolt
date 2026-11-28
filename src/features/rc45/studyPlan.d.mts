import type {CourseId} from "../rc32/legacyRecords";
export type StudyTask={course:CourseId;index:number;label:string;minutes:number;done:boolean};
export type StudySettings={start:string;budgets:number[];strategy:"balanced"|"course-first";courses:CourseId[];block:number};
export type StudyBlock={course:CourseId;index:number;label:string;minutes:number;part:number;totalMinutes:number};
export type StudyDay={date:string;budget:number;planned:number;free:number;blocks:StudyBlock[]};
export type CourseWorkload={course:CourseId;totalMinutes:number;plannedMinutes:number;remainingMinutes:number};
export type StudyPlan={days:StudyDay[];remaining:{course:CourseId;index:number;label:string;minutes:number}[];total:number;planned:number;unscheduled:number;capacity:number;courseTotals:CourseWorkload[]};
export function buildStudyPlan(tasks:StudyTask[],settings:StudySettings):StudyPlan;
export function makePlanText(plan:StudyPlan,courseLabels:Record<CourseId,string>):string;
