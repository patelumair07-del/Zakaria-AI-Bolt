import {describe,it,expect} from "vitest";
import {SURAHS} from "../../zakaria-ai/quran/surahs";
import {COURSE_TASKS} from "../rc32/legacyRecords";
import {hifzRound,courseRound,initialMarks,updateMark,reviewSummary,reviewText,MARKS,nextFocus,reviewPage,type ReviewMark} from "./reviewSession";
describe("RC54 bounded personal review workshop",()=>{
 it.each(SURAHS)("uses valid first and last boundaries for surah $number",s=>{
 const last=s.numberOfAyahs,first=Math.max(1,last-29),round=hifzRound(String(s.number),String(first),String(last),"Sabqi");
 expect(round.items.length).toBe(last-first+1);expect(round.items[round.items.length-1]).toBe(s.number+":"+last);expect(()=>hifzRound(String(s.number),"1",String(last+1),"Sabaq")).toThrow();
 });
 it.each([["2","1","31"],["1","7","1"],["1","0","1"],["115","1","1"],["1","1.2","7"]])("rejects invalid or oversized portions %s %s %s",(s,a,b)=>expect(()=>hifzRound(s,a,b,"Sabaq")).toThrow());
 it.each(["alim","sanatayn","naazirah","arabic"] as const)("uses existing course tasks for %s",c=>expect(courseRound(c).items).toEqual(COURSE_TASKS[c]));
 it("keeps marks independent from the original array",()=>{const start=initialMarks(3);const next=updateMark(start,1,"teacher");expect(start).toEqual(["unreviewed","unreviewed","unreviewed"]);expect(next).toEqual(["unreviewed","teacher","unreviewed"]);expect(()=>updateMark(next,3,"repeat")).toThrow();expect(()=>updateMark(next,-1,"repeat")).toThrow();});
 it("conserves all counts and produces a complete ordered focus queue",()=>{for(const a of MARKS)for(const b of MARKS)for(const c of MARKS){const s=reviewSummary([a,b,c]);expect(Object.values(s.counts).reduce((n,v)=>n+v,0)).toBe(3);expect(s.reviewed).toBe(3-s.counts.unreviewed);expect(s.priority).toEqual([...s.groups.teacher,...s.groups.repeat,...s.groups.prompted,...s.groups.unreviewed]);expect(new Set(s.priority).size).toBe(s.priority.length);expect(s.priority.length).toBe(3-s.counts.independent)}});
 it("rejects sparse, unknown and oversized states",()=>{for(const bad of [Array(3),["verified"],[],Array(31).fill("repeat")])expect(()=>reviewSummary(bad as ReviewMark[])).toThrow();for(const n of [0,31,1.5,NaN])expect(()=>initialMarks(n)).toThrow();});
 it("visits the prioritised queue and wraps, skipping independently reviewed items",()=>{
 const marks:ReviewMark[]=["independent","repeat","teacher","unreviewed","prompted"];
 expect(nextFocus(marks)).toBe(2);expect(nextFocus(marks,2)).toBe(1);expect(nextFocus(marks,1)).toBe(4);expect(nextFocus(marks,4)).toBe(3);expect(nextFocus(marks,3)).toBe(2);
 expect(nextFocus(["independent"])).toBeNull();expect(nextFocus(marks,0)).toBe(2);expect(()=>nextFocus(marks,5)).toThrow();
 });
 it("maps every supported review item to its correct page",()=>{for(let len=1;len<=30;len++)for(let i=0;i<len;i++)expect(reviewPage(i,len)).toBe(Math.floor(i/6));for(const [i,n] of [[-1,1],[1,1],[0,0],[0,31],[0,1.5]])expect(()=>reviewPage(i,n)).toThrow();});
 it("labels every reflection as self-reported and preserves all references",()=>{const r=hifzRound("1","1","2","Manzil");expect(reviewText(r,["teacher","repeat"])).toContain("1:1 — Ask my teacher");expect(reviewText(r,["teacher","repeat"])).toContain("not a teacher grade");expect(()=>reviewText(r,["teacher"])).toThrow();});
});
