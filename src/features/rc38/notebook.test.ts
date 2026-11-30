import {describe,it,expect} from "vitest";
import {NOTEBOOK_KEY,parseNotebook,readNotebook,newNote,saveNotebook,searchNotebook,parseNotebookBackup,mergeMissingNotes} from "./notebook";
import {DIRECTORY,knownGroupsValid,directorySearch} from "./navigation";
const note=newNote("test-id","Example title","Example note","2:255",1);
function store(raw:string|null=null){let value=raw;return {getItem:()=>value,setItem:(_k:string,v:string)=>{value=v},removeItem:()=>{value=null}}}
describe("Recovered guest notebook",()=>{
 it("preserves original source metadata and unknown item fields on review",()=>{const original={...note,source:{reference:"2:255",custom:"preserve"},future:"keep"};const raw=JSON.stringify({version:1,items:[original]});const s=store(raw);const items=parseNotebook(raw);saveNotebook(s,raw,items.map(i=>({...i,checkedByUser:true})));expect(JSON.parse(s.getItem()!).items[0]).toEqual({...original,checkedByUser:true})});
 it("writes explicit notes in original format",()=>{const s=store();saveNotebook(s,null,[note]);expect(readNotebook(s).items).toEqual([note]);expect(NOTEBOOK_KEY).toBe("zakaria-ai.study-notebook.v1")});
 it("blocks corrupt, oversized and duplicate records",()=>{expect(readNotebook(store("{bad")).blocked).toBe(true);expect(()=>parseNotebook(JSON.stringify({version:1,items:[note,note]}))).toThrow();expect(()=>parseNotebook(" ".repeat(120001))).toThrow()});
 it("rejects stale and unknown envelope fields",()=>{const raw=JSON.stringify({version:1,items:[note],extra:true});const s=store(raw);expect(()=>saveNotebook(s,raw,[note])).toThrow(/Unsupported/);expect(()=>saveNotebook(s,null,[note])).toThrow(/changed/);expect(s.getItem()).toBe(raw)});
 it("rolls back a mutation then throw without removing old notes",()=>{const raw=JSON.stringify({version:1,items:[note]});const s=store(raw);let first=true;const bad={...s,setItem:(k:string,v:string)=>{s.setItem(k,v);if(first){first=false;throw Error()}}};expect(()=>saveNotebook(bad,raw,[])).toThrow(/restored/);expect(s.getItem()).toBe(raw)});
 it("searches and filters personal review independently",()=>{expect(searchNotebook([note],"2:255",true)).toEqual([note]);expect(searchNotebook([{...note,checkedByUser:true}],"",true)).toEqual([])});
 it("refuses invalid new note fields",()=>{expect(()=>newNote("id"," ","note","",1)).toThrow();expect(()=>newNote("id","Title","x".repeat(2501),"",1)).toThrow()});
});
describe("Recovered route groups and community directory",()=>{
 it("includes 24 unique canonical identities",()=>expect(knownGroupsValid()).toBe(true));
 it("includes seven fixed HTTPS directory sources",()=>{expect(DIRECTORY).toHaveLength(7);expect(DIRECTORY.every(d=>d.href.startsWith("https://"))).toBe(true)});
 it("filters archived schools without claiming current availability",()=>expect(directorySearch("Rida","Schools")).toHaveLength(2));
});

describe("Private notebook import",()=>{
 it("preserves original existing content and imports missing identities only",()=>{
  const second=newNote("another","Other title","Other text","",2);
  const archive=JSON.stringify({format:"zakaria-ai.study-notebook.backup",version:1,exportedAt:3,items:[{...note,answer:"different"},second]});
  expect(mergeMissingNotes([note],parseNotebookBackup(archive))).toEqual({items:[note,second],added:1,skipped:1});
 });
 it("rejects malformed archive and excess note limit",()=>{
  expect(()=>parseNotebookBackup("{}")).toThrow();expect(()=>parseNotebookBackup(" ".repeat(180001))).toThrow();
  const full=Array.from({length:30},(_,i)=>({...note,id:String(i)}));expect(()=>mergeMissingNotes(full,[note])).toThrow();
 });
});
