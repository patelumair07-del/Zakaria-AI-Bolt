import {describe,it,expect} from "vitest";
import {SOURCE_DIRECTORY} from "../../rc52/websiteSources.mjs";
import {sourceDraft,encodePacket,decodePacket,saveDraft,rankApproved,type SourceDraft} from "../knowledgePipeline.mjs";
const draft:SourceDraft={category:"quran",language:"en",title:"Candidate",claim:"Unreviewed wording",sourceTitle:"Edition",sourceReference:"Page 1",websiteId:"",reviewQuestion:"Check wording and context?"};
describe("pending review packet",()=>{
 it("roundtrips and never accepts approval metadata",()=>{expect(decodePacket(encodePacket([draft],SOURCE_DIRECTORY),SOURCE_DIRECTORY)).toEqual([draft]);for(const extra of [{approved:true},{approvedBy:"someone"},{verificationStatus:"verified"},{provenance:"official-zakaria"}])expect(()=>sourceDraft({...draft,...extra},SOURCE_DIRECTORY)).toThrow()});
 it("rejects duplicate, malformed and oversized drafts",()=>{expect(()=>encodePacket([draft,draft],SOURCE_DIRECTORY)).toThrow();expect(()=>saveDraft([draft],draft,-1,SOURCE_DIRECTORY)).toThrow();expect(()=>sourceDraft({...draft,title:""},SOURCE_DIRECTORY)).toThrow();expect(()=>decodePacket("x".repeat(180001),SOURCE_DIRECTORY)).toThrow()});
 it("keeps official website identifiers constrained to community records",()=>{for(const s of SOURCE_DIRECTORY){expect(sourceDraft({...draft,category:"zakaria",websiteId:s.id},SOURCE_DIRECTORY).websiteId).toBe(s.id);expect(()=>sourceDraft({...draft,websiteId:s.id},SOURCE_DIRECTORY)).toThrow()}});
});
describe("approved knowledge ranking (synthetic fixtures)",()=>{
 const a={id:"a",title:"Prayer times",content:"Prayer timetable",sourceTitle:"Fixture"};const b={id:"b",title:"Arabic grammar",content:"Vocabulary",sourceTitle:"Fixture"};const c={id:"c",title:"الصَّلَاة",content:"العبادة",sourceTitle:"Fixture"};
 it("matches relevant natural questions and Arabic marks",()=>{expect(rankApproved("What are the prayer times?",[b,a])).toEqual([a]);expect(rankApproved("الصلاة",[a,b,c])).toEqual([c]);expect(rankApproved("prayerful",[a])).toEqual([])});
 it("fails closed for duplicate IDs, meaningless queries and invalid limits",()=>{expect(rankApproved("prayer",[a,a])).toEqual([]);expect(rankApproved("what is the",[a])).toEqual([]);expect(rankApproved("prayer",[a],-1)).toEqual([])});
});

it("preserves Bengali combining marks and roundtrips escape-expanded maximum packets",()=>{const d={id:"bn",title:"বাংলা",content:"ইসলাম",sourceTitle:"Fixture"};expect(rankApproved("বাংলা",[d])).toEqual([d]);const rows=Array.from({length:20},(_,i)=>({...draft,title:String(i)+"\\".repeat(150),claim:"\\".repeat(1600),sourceTitle:"\\".repeat(240),sourceReference:"\\".repeat(400),reviewQuestion:"\\".repeat(800)}));const text=encodePacket(rows,SOURCE_DIRECTORY);expect(text.length).toBeGreaterThan(90000);expect(decodePacket(text,SOURCE_DIRECTORY)).toEqual(rows)});
