import {describe,it,expect} from "vitest";
import {blankStudy,blankDawah,readLegacy,writeExpected,canonicalRecord,COURSES,AREAS,BACKUP_KEYS} from "./legacyRecords";
import {DAWAH_CONVERSATION_KEY,emptyDawahConversation} from "../rc98/dawahConversation.mjs";
function store(before:Record<string,string>={}){
 const entries=new Map(Object.entries(before));
 return {entries,getItem:(k:string)=>entries.get(k)??null,
  setItem:(k:string,v:string)=>{entries.set(k,v)},removeItem:(k:string)=>{entries.delete(k)}};
}
describe("Original RC31 study and Dawah storage contract",()=>{
 it("uses five original course schemas, 3 tasks each",()=>{
  expect(COURSES).toHaveLength(5);expect(blankStudy()).toEqual({version:1,done:[false,false,false],mins:[15,15,15]});
 });
 it("retains six Dawah areas and 18 private checkmarks",()=>{
  expect(AREAS).toHaveLength(6);expect(Object.values(blankDawah().areas).flat()).toHaveLength(18);
 });
 it("does not overwrite an invalid record",()=>{
  const s=store({zakaria_revision_session_v1_hifz:"{broken"});
  expect(readLegacy(s,"zakaria_revision_session_v1_hifz",blankStudy).blocked).toBe(true);
  expect(()=>writeExpected(s,"zakaria_revision_session_v1_hifz",blankStudy(),null)).toThrow(/another tab/);
  expect(s.getItem("zakaria_revision_session_v1_hifz")).toBe("{broken");
 });
 it("blocks stale-write conflicts without mutating newer saved bytes",()=>{
  const key="zakaria_revision_session_v1_hifz",s=store({[key]:'{"version":1,"done":[false,false,false],"mins":[15,15,15]}'});
  expect(()=>writeExpected(s,key,blankStudy(),"old")).toThrow(/another tab/);
  expect(s.entries.get(key)).toContain('"version":1');
 });
 it("saves original format and reads it back",()=>{
  const s=store(),key="zakaria_revision_session_v1_hifz";
  const v=blankStudy();v.done[1]=true;const raw=writeExpected(s,key,v,null);
  expect(JSON.parse(raw)).toEqual(v);
  expect(readLegacy(s,key,blankStudy).value.done[1]).toBe(true);
 });
 it("adds the new conversation plan without changing the six legacy keys",()=>{expect(BACKUP_KEYS).toHaveLength(8);expect(canonicalRecord(DAWAH_CONVERSATION_KEY,emptyDawahConversation())).toBe(JSON.stringify(emptyDawahConversation()))});
 it("rejects unsupported keys or extra fields",()=>{
  expect(()=>canonicalRecord("unlisted",{version:1})).toThrow();
  expect(()=>canonicalRecord("zakaria_dawah_prep_v1",{...blankDawah(),secret:true})).toThrow();
  expect(()=>canonicalRecord("zakaria_revision_session_v1_hifz",{...blankStudy(),metadata:"x"})).toThrow();
 });
 it("does not silently overwrite when readback fails",()=>{
  const key="zakaria_revision_session_v1_hifz",s=store();s.setItem=(k,v)=>{s.entries.set(k,v+" ");};
  expect(()=>writeExpected(s,key,blankStudy(),null)).toThrow(/Save failed/);
 });
});
