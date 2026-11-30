import {portionTarget} from "../rc40/hifzPractice";
import {COURSE_TASKS,COURSE_NAMES,type CourseId} from "../rc32/legacyRecords";
export const STAGES=["Sabaq","Sabqi","Manzil"] as const;
export const MARKS=["unreviewed","independent","prompted","repeat","teacher"] as const;
export type ReviewMark=typeof MARKS[number];
export type Stage=typeof STAGES[number];
export type ReviewRound={title:string;items:string[];reference?:string};
export const MARK_LABELS:Record<ReviewMark,string>={unreviewed:"Not reviewed",independent:"Reviewed independently",prompted:"Prompt or help needed",repeat:"Needs repetition",teacher:"Ask my teacher"};
export function hifzRound(surah:string,start:string,end:string,stage:Stage):ReviewRound{
 if(!STAGES.includes(stage))throw Error("Choose a valid revision category.");
 const p=portionTarget(surah,start,end);
 if(p.count>30)throw Error("Choose up to 30 ayahs per review round. Split longer portions into smaller rounds.");
 return {title:stage+" — "+p.surah+":"+p.start+"–"+p.end,items:Array.from({length:p.count},(_,i)=>p.surah+":"+(p.start+i)),reference:p.url};
}
export function courseRound(course:Exclude<CourseId,"hifz">):ReviewRound{
 if(course==="hifz" as CourseId||!Object.prototype.hasOwnProperty.call(COURSE_TASKS,course))throw Error("Choose a supported Madrasah course.");
 return {title:COURSE_NAMES[course]+" — personal lesson review",items:[...COURSE_TASKS[course]]};
}
export function initialMarks(length:number):ReviewMark[]{
 if(!Number.isInteger(length)||length<1||length>30)throw Error("Invalid review size.");
 return Array.from({length},()=>"unreviewed");
}
export function validMarks(value:unknown):ReviewMark[]{
 if(!Array.isArray(value)||value.length<1||value.length>30)throw Error("Invalid review marks.");
 const list=Array.from(value);
 if(list.some(m=>!MARKS.includes(m)))throw Error("Invalid review mark.");
 return list;
}
export function updateMark(marks:readonly ReviewMark[],index:number,mark:ReviewMark):ReviewMark[]{
 const list=validMarks(marks);
 if(!Number.isInteger(index)||index<0||index>=list.length||!MARKS.includes(mark))throw Error("Invalid review change.");
 return list.map((v,i)=>i===index?mark:v);
}
export function reviewSummary(marks:readonly ReviewMark[]){
 const list=validMarks(marks),counts=Object.fromEntries(MARKS.map(m=>[m,0])) as Record<ReviewMark,number>;
 const groups=Object.fromEntries(MARKS.map(m=>[m,[] as number[]])) as Record<ReviewMark,number[]>;
 list.forEach((mark,i)=>{counts[mark]++;groups[mark].push(i)});
 return {total:list.length,reviewed:list.length-counts.unreviewed,counts,groups,priority:[...groups.teacher,...groups.repeat,...groups.prompted,...groups.unreviewed]};
}
export function reviewText(round:ReviewRound,marks:readonly ReviewMark[]){
 const summary=reviewSummary(marks);
 if(round.items.length!==summary.total)throw Error("Review does not match its portion.");
 return ["Zakaria AI — personal study reflection",round.title,"Self-reported; not a teacher grade or recitation assessment.",summary.reviewed+" of "+summary.total+" reviewed",...round.items.map((item,i)=>item+" — "+MARK_LABELS[marks[i]]),"Follow up: "+(summary.priority.length?summary.priority.map(i=>round.items[i]).join(", "):"No follow-up flagged; continue your teacher’s revision plan.")].join("\n");
}

export function nextFocus(marks:readonly ReviewMark[],after=-1):number|null{
 const {priority}=reviewSummary(marks);
 if(!Number.isInteger(after)||after< -1||after>=marks.length)throw Error("Invalid focus position.");
 if(!priority.length)return null;
 const position=priority.indexOf(after);
 return priority[(position+1)%priority.length];
}
export function reviewPage(index:number,length:number,pageSize=6):number{
 if(!Number.isInteger(length)||length<1||length>30||!Number.isInteger(index)||index<0||index>=length||!Number.isInteger(pageSize)||pageSize<1||pageSize>30)throw Error("Invalid review page.");
 return Math.floor(index/pageSize);
}
