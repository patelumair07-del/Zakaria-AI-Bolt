import {describe,it,expect} from "vitest";
import {rankApproved} from "./knowledgePipeline.mjs";
const doc=(id,title,content="A neutral reference body.",sourceTitle="Reference publisher",extra={})=>({id,title,content,sourceTitle,category:"islamic",provenance:"general-islamic",verificationStatus:"verified",approved:true,approvedBy:"Qualified reviewer",approvedAt:"2026-01-01T10:00:00.000Z",lastCheckedAt:"2026-01-02T10:00:00.000Z",sourceReference:{kind:"text",reference:"Volume 1, page 2"},language:"en",createdAt:"2026-01-01",updatedAt:"2026-01-02",...extra});
describe("RC56 reviewed-library ranking",()=>{
 it("ranks a title match above a body-only match",()=>{const title=doc("a","Prayer foundations","A short explanation.");const body=doc("b","General reference","Prayer foundations are mentioned here.");expect(rankApproved("prayer foundations",[body,title]).map(x=>x.id)).toEqual(["a","b"])});
 it("prefers exact title phrases over partial title coverage",()=>{const exact=doc("a","Prayer and fasting","General overview.");const partial=doc("b","Prayer","Fasting and other topics.");expect(rankApproved("prayer fasting",[partial,exact])[0].id).toBe("a")});
 it("matches Unicode-normalised Arabic diacritics and tatweel",()=>{const arabic=doc("a","الصلاة","معلومات عامة");expect(rankApproved("الصَّلَاة",[arabic]).map(x=>x.id)).toEqual(["a"])});
 it("normalises accented Latin text",()=>{const source=doc("a","Fiqh","A general explanation of practice.");expect(rankApproved("fiqh",[source]).map(x=>x.id)).toEqual(["a"])});
 it("ignores common question stop words",()=>{const source=doc("a","Prayer","A concise reference.");expect(rankApproved("what is the prayer",[source]).map(x=>x.id)).toEqual(["a"])});
 it("requires meaningful query coverage",()=>{const source=doc("a","Prayer","A reference about prayer.");expect(rankApproved("prayer inheritance business",[source])).toEqual([])});
 it("quarantines duplicate document IDs",()=>{expect(rankApproved("prayer",[doc("dup","Prayer"),doc("dup","Prayer details")])).toEqual([])});
 it("skips malformed or blank records",()=>{expect(rankApproved("prayer",[null,doc("blank","   "),doc("good","Prayer")]).map(x=>x.id)).toEqual(["good"])});
 it("uses stable ID ordering for equal scores",()=>{expect(rankApproved("prayer",[doc("z","Prayer"),doc("a","Prayer")]).map(x=>x.id)).toEqual(["a","z"])});
 it("enforces the bounded result limit",()=>{const docs=Array.from({length:7},(_,i)=>doc(String(i),"Prayer"));expect(rankApproved("prayer",docs,3)).toHaveLength(3);expect(rankApproved("prayer",docs,21)).toEqual([])});
 it("does not return results for empty, punctuation-only or oversized queries",()=>{const source=doc("a","Prayer");expect(rankApproved("",[source])).toEqual([]);expect(rankApproved("!!!",[source])).toEqual([]);expect(rankApproved("x".repeat(1201),[source])).toEqual([])});
 it("ignores non-string source fields and empty IDs",()=>{expect(rankApproved("prayer",[{...doc("a","Prayer"),content:12},doc("","Prayer")])).toEqual([])});
});
