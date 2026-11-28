/** Original revision, Dawah and recovered RC23 portable prayer contract; no cloud or implicit migration. */
import {PRAYER_KEY,canonicalPrayers} from "../rc35/portablePrayers";
import {DAWAH_CONVERSATION_KEY,serialiseDawahConversation,type DawahConversation} from "../rc98/dawahConversation.mjs";
export const COURSE_TASKS={
 hifz:["Sabaq — new portion","Sabqi — recent revision","Manzil — older revision"],
 alim:["Review assigned lesson","Revise grammar or terminology","Prepare teacher question"],
 sanatayn:["Review assigned topic","Check assigned reference","Prepare teacher question"],
 naazirah:["Practise teacher-assigned portion","Review teacher feedback","Prepare recitation question"],
 arabic:["Revise vocabulary","Practice grammar","Review assigned exercise"]
} as const;
export const COURSE_NAMES:Record<CourseId,string>={
 hifz:"Hifz",alim:"Alimiyyah",sanatayn:"Sanatayn",naazirah:"Naazirah / Tajweed",arabic:"Arabic foundations"
};
export type CourseId="hifz"|"alim"|"sanatayn"|"naazirah"|"arabic";
export const DAWAH_TASKS={
 qualities:{label:"Six qualities — reflection",tasks:["Review the topic with a trusted teacher or approved material","Write down one question for your next discussion","Choose one practical action for personal reflection"]},
 taleem:{label:"Taleem — preparation",tasks:["Confirm the reading material with the organiser","Prepare a short, source-checked reading","Allow time for questions and clarification"]},
 mashwarah:{label:"Mashwarah — preparation",tasks:["Confirm the meeting details with the organiser","Prepare a practical question or agenda item","Review agreed actions privately afterwards"]},
 gasht:{label:"Gasht — preparation",tasks:["Check the arrangements with the local organiser","Plan to respect consent and personal boundaries","Review the agreed meeting and travel arrangements"]},
 khurooj:{label:"Khurooj — preparation",tasks:["Confirm arrangements and dates with the organiser","Consider personal, family, study and work commitments","Plan safe travel and essential supplies"]},
 sharing:{label:"Dawah — sharing responsibly",tasks:["Check the original source before sharing a teaching","Avoid pressure; respect the other person’s choice","Refer unresolved religious questions to a qualified scholar"]}
} as const;
export type DawahId=keyof typeof DAWAH_TASKS;
export const COURSES=Object.keys(COURSE_TASKS) as CourseId[];
export const AREAS=Object.keys(DAWAH_TASKS) as DawahId[];
export const LEGACY_KEYS=[...COURSES.map(id=>"zakaria_revision_session_v1_"+id),"zakaria_dawah_prep_v1"] as const;
export const BACKUP_KEYS=[...LEGACY_KEYS,PRAYER_KEY,DAWAH_CONVERSATION_KEY] as const;
export const MINUTES=[5,10,15,20,25,30,45,60] as const;
export type StudyValue={version:1;done:boolean[];mins:number[]};
export type DawahValue={version:1;areas:Record<DawahId,boolean[]>};
export type SavedRecord<T>={value:T;raw:string|null;blocked:boolean;notice:string};
export interface LocalStore {getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
export function blankStudy():StudyValue{return {version:1,done:[false,false,false],mins:[15,15,15]}}
export function blankDawah():DawahValue{
 return {version:1,areas:Object.fromEntries(AREAS.map(k=>[k,[false,false,false]])) as Record<DawahId,boolean[]>};
}
function obj(v:unknown):v is Record<string,unknown>{return typeof v==="object"&&v!==null&&!Array.isArray(v)}
function exact(v:Record<string,unknown>,keys:readonly string[]):boolean{
 return Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
}
export function canonicalRecord(key:string,payload:unknown):string{
 if(key===PRAYER_KEY)return canonicalPrayers(payload);
 if(key===DAWAH_CONVERSATION_KEY)return serialiseDawahConversation(payload as DawahConversation);
 if(!LEGACY_KEYS.includes(key as typeof LEGACY_KEYS[number])||!obj(payload)||payload.version!==1)throw Error("Unsupported personal record schema.");
 if(key==="zakaria_dawah_prep_v1"){
  if(!exact(payload,["version","areas"])||!obj(payload.areas)||!exact(payload.areas,AREAS))throw Error("Invalid Dawah fields.");
  const areaObject=payload.areas as Record<string,unknown>;
  const areas=Object.fromEntries(AREAS.map(area=>{
   const checks=areaObject[area];
   if(!Array.isArray(checks)||checks.length!==3||!checks.every((x:unknown)=>typeof x==="boolean"))throw Error("Invalid Dawah checkmarks.");
   return [area,[...checks]];
  }));
  return JSON.stringify({version:1,areas});
 }
 if(!exact(payload,["version","done","mins"])||!Array.isArray(payload.done)||payload.done.length!==3||
  !payload.done.every(x=>typeof x==="boolean")||!Array.isArray(payload.mins)||payload.mins.length!==3||
  !payload.mins.every(x=>typeof x==="number"&&MINUTES.includes(x as typeof MINUTES[number])))
  throw Error("Invalid revision session values.");
 return JSON.stringify({version:1,done:[...payload.done],mins:[...payload.mins]});
}
export function readLegacy<T>(store:Pick<LocalStore,"getItem">,key:string,blank:()=>T):SavedRecord<T>{
 let raw:string|null=null;
 try{
  raw=store.getItem(key);
  if(raw===null)return {value:blank(),raw,blocked:false,notice:""};
  if(raw.length>(key===PRAYER_KEY?2_000_000:key==="zakaria_dawah_prep_v1"?2048:1024))throw Error("Oversized record.");
  const canonical=canonicalRecord(key,JSON.parse(raw));
  return {value:JSON.parse(canonical) as T,raw,blocked:false,notice:""};
 }catch{return {value:blank(),raw,blocked:true,notice:"Saved record cannot be read. It was not overwritten."}}
}
export function writeExpected(store:LocalStore,key:string,payload:unknown,expected:string|null):string{
 const next=canonicalRecord(key,payload);
 const current=store.getItem(key);
 if(current!==expected)throw Error("Saved data changed in another tab. Export your draft, then reload.");
 try{
  store.setItem(key,next);
  if(store.getItem(key)!==next)throw Error("Saved data could not be verified.");
  return next;
 }catch{
  let restored=false;
  try{
   if(store.getItem(key)===next){
    if(expected===null)store.removeItem(key);else store.setItem(key,expected);
   }
   restored=store.getItem(key)===expected;
  }catch{}
  throw Error(restored?"Save failed and original data was restored.":"Save failed; restoration could not be confirmed. Preserve your backup.");
 }
}
export function draftExport(title:string,text:string){
 if(typeof document==="undefined"||typeof URL.createObjectURL!=="function")throw Error("Download unavailable in this browser.");
 const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
 const anchor=document.createElement("a");anchor.href=url;anchor.download=title;document.body.appendChild(anchor);anchor.click();anchor.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
}
