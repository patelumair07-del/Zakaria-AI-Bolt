import {describe,it,expect} from "vitest";
import {blankReview,rotation,nextSabqi,canonicalReview,dayNumber,dateAt,loadReview,saveReview,REVIEW_KEY} from "./reviewPlan";
function store(raw:string|null=null){let value=raw;return {getItem:()=>value,setItem:(_k:string,v:string)=>{value=v},removeItem:()=>{value=null}}}
describe("RC41 personal revision planning",()=>{
 it("rotates selected portions in ascending groups, independently of personal review",()=>{const p={...blankReview("2026-11-24"),selected:[5,1,3],reviewed:[30],daily:2};expect(rotation(p,4).map(d=>d.juz)).toEqual([[1,3],[5],[1,3],[5]]);expect(p.reviewed).toEqual([30]);expect(nextSabqi(p)).toBe("2026-11-27")});
 it.each(["2026-02-29","2026-04-31","2026-13-01","1999-01-01","2100-01-01","2026-2-01"])("rejects invalid date %s",d=>expect(()=>dayNumber(d)).toThrow());
 it("handles leap years and year rollover",()=>{expect(dateAt(dayNumber("2028-02-28")+1)).toBe("2028-02-29");expect(nextSabqi({...blankReview("2026-12-30"),interval:3})).toBe("2027-01-02")});
 it.each([[0],[31],[1,1],[1.5],["1"]].map(selected=>({selected})))("rejects invalid Juz list $selected",({selected})=>expect(()=>canonicalReview({...blankReview("2026-11-24"),selected})).toThrow());
 it("rejects sparse Juz selections before serialisation",()=>expect(()=>canonicalReview({...blankReview("2026-11-24"),selected:Array(2)})).toThrow());
 it("rejects plans whose preview extends beyond supported calendar bounds",()=>{expect(()=>blankReview("2099-12-02")).toThrow(/no later/);expect(rotation(blankReview("2099-12-01"),31)[30].date).toBe("2099-12-31")});
 it("preserves a blank rotation and rejects unknown envelope fields",()=>{const p=blankReview("2026-11-24");expect(rotation(p).every(d=>!d.juz.length)).toBe(true);expect(()=>canonicalReview({...p,extra:true})).toThrow()});
 it("does not overwrite unreadable or stale local plans",()=>{const p=blankReview("2026-11-24");const s=store("{bad");expect(loadReview(s,p.start).blocked).toBe(true);expect(()=>saveReview(s,null,p)).toThrow();expect(s.getItem()).toBe("{bad")});
 it("writes only explicit plans and conditionally rolls back failure",()=>{const p=blankReview("2026-11-24"),s=store();const raw=saveReview(s,null,p);const bad={...s,setItem:(k:string,v:string)=>{s.setItem(k,v);if(v!==raw)throw Error()}};expect(()=>saveReview(bad,raw,{...p,reviewed:[1]})).toThrow(/restored/);expect(s.getItem()).toBe(raw);expect(REVIEW_KEY).toBe("zakaria_personal_hifz_review_v1")});
});
