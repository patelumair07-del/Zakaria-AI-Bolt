
import {describe,it,expect} from "vitest";
import {checkpointKey,keepCheckpoint,resumeCheckpoint,discardCheckpoint,parseCheckpoint} from "./studyCheckpoint";
import {blankStudy,COURSES} from "../rc32/legacyRecords";
function store(){const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}}}
describe("Explicit interrupted draft recovery",()=>{
 it.each(COURSES)("resumes %s without modifying the saved session",course=>{
 const s=store(),draft=blankStudy();draft.done[0]=true;const raw=keepCheckpoint(s,course,null,draft);
 expect(resumeCheckpoint(raw,course,null,false)).toEqual(draft);expect(s.getItem("zakaria_revision_session_v1_"+course)).toBeNull();
 expect(()=>keepCheckpoint(s,course,null,blankStudy())).toThrow(/already exists/);
 expect(()=>resumeCheckpoint(raw,course,null,true)).toThrow(/unsaved draft/);
 discardCheckpoint(s,course,raw);expect(s.getItem(checkpointKey(course))).toBeNull();
 });
 it("rejects stale saved sessions and stale discard",()=>{const s=store(),raw=keepCheckpoint(s,"hifz",null,blankStudy());const changed=JSON.stringify(blankStudy());s.setItem("zakaria_revision_session_v1_hifz",changed);expect(()=>resumeCheckpoint(raw,"hifz",changed,false)).toThrow(/baseline/);expect(()=>discardCheckpoint(s,"hifz","other")).toThrow(/changed/);expect(s.getItem(checkpointKey("hifz"))).toBe(raw)});
 it("rejects invalid checkpoint shapes and wrong course",()=>{const s=store(),raw=keepCheckpoint(s,"hifz",null,blankStudy());expect(()=>parseCheckpoint(raw,"alim")).toThrow();expect(()=>parseCheckpoint("{bad","hifz")).toThrow()});
 it("rolls back a mutation-then-throw without touching saved session",()=>{const s=store(),bad={...s,setItem:(k:string,v:string)=>{s.setItem(k,v);throw Error()}};expect(()=>keepCheckpoint(bad,"hifz",null,blankStudy())).toThrow();expect(s.getItem(checkpointKey("hifz"))).toBeNull()});
});
