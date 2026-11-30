import {describe,it,expect} from "vitest";
import {SURAHS} from "../../zakaria-ai/quran/surahs";
import {canonicalEntry,captureEntry,decodePortfolio,encodePortfolio,portfolioSummary,type ReviewEntry} from "./portfolio.mjs";
import {resolveReviewRound as resolve} from "./resolveRound";
const hifz=(surah:number,start=1,end=1):ReviewEntry=>({target:{course:"hifz",surah,start,end,stage:"Sabaq"},marks:Array.from({length:end-start+1},()=>"teacher")});
describe("RC55 review portfolio",()=>{
 it.each(SURAHS.map(s=>[s.number,s.numberOfAyahs]))("roundtrips valid last ayah of surah %i",(surah,last)=>{const e=hifz(surah,last,last);expect(decodePortfolio(encodePortfolio([e],resolve),resolve)).toEqual([e]);expect(()=>canonicalEntry(hifz(surah,last+1,last+1),resolve)).toThrow()});
 it("roundtrips all four non-Hifz courses",()=>{const list:ReviewEntry[]=(["alim","sanatayn","naazirah","arabic"] as const).map(course=>({target:{course},marks:["teacher","repeat","prompted"]}));expect(decodePortfolio(encodePortfolio(list,resolve),resolve)).toEqual(list);expect(portfolioSummary(list,resolve)).toMatchObject({rounds:4,total:12,reviewed:12,counts:{teacher:4,repeat:4,prompted:4}})});
 it("rejects invalid actual ranges, sparse marks, extra metadata and duplicate entries",()=>{for(const value of [hifz(1,7,8),hifz(2,1,31),{...hifz(1),marks:new Array(1)},{...hifz(1),note:"private"}])expect(()=>canonicalEntry(value,resolve)).toThrow();expect(()=>encodePortfolio([hifz(1),hifz(1)],resolve)).toThrow()});
 it("limits capacity, does not mutate originals and requires explicit replacement",()=>{const list=Array.from({length:12},(_,i)=>hifz(i+1));expect(()=>captureEntry(list,hifz(13),resolve)).toThrow();expect(()=>captureEntry(list,hifz(1),resolve)).toThrow();const changed:ReviewEntry={...hifz(1),marks:["repeat"]};expect(captureEntry(list,changed,resolve,true)[0]).toEqual(changed);expect(list[0].marks).toEqual(["teacher"])});
 it("rejects oversize, unsupported and malformed text",()=>{for(const raw of ["", "null", "{}", "x".repeat(24001),JSON.stringify({format:"zakaria-review-portfolio",version:2,entries:[]})])expect(()=>decodePortfolio(raw,resolve)).toThrow()});
});
