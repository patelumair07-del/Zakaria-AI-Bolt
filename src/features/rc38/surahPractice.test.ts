
import {describe,it,expect} from "vitest";
import {practiceQuestion} from "./surahPractice";
describe("Surah recognition practice",()=>{
 it.each(Array.from({length:114},(_,i)=>i))("has distinct valid choices for surah index %i",i=>{
 const q=practiceQuestion(i);expect(q.number).toBe(i+1);expect(new Set(q.options).size).toBe(4);expect(q.options).toContain(q.number);expect(q.options.every(v=>v>=1&&v<=114)).toBe(true);
 });
 it("rejects invalid indices",()=>{for(const i of [-1,114,1.1,NaN])expect(()=>practiceQuestion(i)).toThrow()});
});
