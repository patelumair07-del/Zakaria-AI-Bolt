
import {describe,it,expect} from "vitest";
import {SURAHS} from "../../zakaria-ai/quran/surahs";
import {portionTarget,elapsedMs,pauseClock,resumeClock,displayClock} from "./hifzPractice";
describe("Manual Sabaq boundary validation",()=>{
 it.each(SURAHS)("checks first and last verse of surah $number",s=>{
 const target=portionTarget(String(s.number),"1",String(s.numberOfAyahs));expect(target.count).toBe(s.numberOfAyahs);
 expect(()=>portionTarget(String(s.number),"1",String(s.numberOfAyahs+1))).toThrow();
 });
 it.each([["1","7","1"],["0","1","1"],["1","0","1"],["1","1.5","2"],["1","1","01"],["https://example.org","1","2"]])("rejects invalid range %s %s %s",(s,a,b)=>expect(()=>portionTarget(s,a,b)).toThrow());
 it("links one ayah or a valid range",()=>{expect(portionTarget("2","255","255").url).toBe("https://quran.com/2/255");expect(portionTarget("1","1","7").url).toBe("https://quran.com/1/1-7")});
});
describe("Monotonic session timer",()=>{
 it("does not count paused time or restart an active timer",()=>{const started=resumeClock({elapsed:0,startedAt:null},100);expect(resumeClock(started,500)).toEqual(started);const paused=pauseClock(started,2100);expect(elapsedMs(paused,9000)).toBe(2000);expect(elapsedMs(resumeClock(paused,10000),13000)).toBe(5000)});
 it("formats elapsed duration without going backwards",()=>{expect(displayClock(65000)).toBe("1:05");expect(elapsedMs({elapsed:10,startedAt:100},90)).toBe(10)});
});
