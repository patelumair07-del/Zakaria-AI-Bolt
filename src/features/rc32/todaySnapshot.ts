/** Read-only RC31/RC32 compatible study snapshot. Never mutates localStorage. */
import {AREAS,COURSES,COURSE_NAMES,COURSE_TASKS,canonicalRecord,type StudyValue,type DawahValue} from './legacyRecords';
export interface StorageReader { getItem(key:string):string|null }
export interface SavedCourse { id:string; label:string; completed:number; total:3; plannedMinutes:number; nextTask:string; nextTaskMinutes:number|null; remainingMinutes:number }
export interface TodaySnapshot { available:boolean; courses:SavedCourse[]; dawah:{completed:number;total:18}|null; invalidKeys:string[]; completed:number; total:number }
export function readTodaySnapshot(storage:StorageReader):TodaySnapshot {
 const snapshot:TodaySnapshot={available:true,courses:[],dawah:null,invalidKeys:[],completed:0,total:0};
 let readableKeys=0;
 function read(key:string,limit:number):unknown {
  const raw=storage.getItem(key);
  readableKeys++;
  if(raw===null)return null;
  if(raw.length>limit)throw Error('oversized');
  return JSON.parse(canonicalRecord(key,JSON.parse(raw)));
 }
 for(const id of COURSES){
  const key='zakaria_revision_session_v1_'+id;
  try {
   const value=read(key,1024) as StudyValue|null;
   if(value===null)continue;
   const flags=value.done,durations=value.mins,completed=flags.filter(Boolean).length;
   const next=flags.findIndex(done=>!done);
   snapshot.courses.push({id,label:COURSE_NAMES[id],completed,total:3,
    plannedMinutes:durations.reduce((a,b)=>a+b,0),
    nextTask:next===-1?'All saved session tasks checked':COURSE_TASKS[id][next],
    nextTaskMinutes:next===-1?null:durations[next],
    remainingMinutes:durations.reduce((sum,duration,index)=>sum+(flags[index]?0:duration),0)});
   snapshot.completed+=completed;snapshot.total+=3;
  }catch{snapshot.invalidKeys.push(key)}
 }
 try{
  const item=read('zakaria_dawah_prep_v1',2048) as DawahValue|null;
  if(item!==null)snapshot.dawah={completed:AREAS.flatMap(k=>item.areas[k]).filter(Boolean).length,total:18};
 }catch{snapshot.invalidKeys.push('zakaria_dawah_prep_v1')}
 // A failing individual key must not hide other readable records.
 if(readableKeys===0){snapshot.available=false;snapshot.invalidKeys=[]}
 return snapshot;
}
