import {canonicalRecord,COURSES,type CourseId,type StudyValue,type LocalStore} from "../rc32/legacyRecords";
export const checkpointKey=(course:CourseId)=>"zakaria_private_study_checkpoint_v1_"+course;
const recordKey=(course:CourseId)=>"zakaria_revision_session_v1_"+course;
export type Checkpoint={version:1;course:CourseId;baseline:string|null;draft:StudyValue};
export function parseCheckpoint(raw:string,course:CourseId):Checkpoint{
 if(raw.length>4096||!COURSES.includes(course))throw Error("Unsupported checkpoint.");
 const v=JSON.parse(raw);
 if(!v||typeof v!=="object"||Array.isArray(v)||Object.keys(v).length!==4||v.version!==1||v.course!==course||!(v.baseline===null||typeof v.baseline==="string"))throw Error("Unsupported checkpoint.");
 if(v.baseline!==null)canonicalRecord(recordKey(course),JSON.parse(v.baseline));
 return {version:1,course,baseline:v.baseline,draft:JSON.parse(canonicalRecord(recordKey(course),v.draft))};
}
export function keepCheckpoint(store:LocalStore,course:CourseId,baseline:string|null,draft:StudyValue){
 if(store.getItem(checkpointKey(course))!==null)throw Error("A checkpoint already exists. Resume or discard it first.");
 if(store.getItem(recordKey(course))!==baseline)throw Error("Saved session changed. No checkpoint created.");
 const raw=JSON.stringify({version:1,course,baseline,draft});
 parseCheckpoint(raw,course);
 const key=checkpointKey(course);
 try{store.setItem(key,raw);if(store.getItem(key)!==raw)throw Error();return raw}
 catch{try{if(store.getItem(key)===raw)store.removeItem(key)}catch{}throw Error("Checkpoint save failed. Check local recovery before retrying.")}
}
export function resumeCheckpoint(raw:string,course:CourseId,baseline:string|null,hasDraft:boolean){
 if(hasDraft)throw Error("An unsaved draft already exists; it will not be overwritten.");
 const value=parseCheckpoint(raw,course);
 if(value.baseline!==baseline)throw Error("The saved session differs from the checkpoint baseline. Resume blocked.");
 return value.draft;
}
export function discardCheckpoint(store:LocalStore,course:CourseId,expected:string){
 const key=checkpointKey(course);
 if(store.getItem(key)!==expected)throw Error("Checkpoint changed. Reload before discarding.");
 store.removeItem(key);if(store.getItem(key)!==null)throw Error("Checkpoint deletion could not be confirmed.");
}
