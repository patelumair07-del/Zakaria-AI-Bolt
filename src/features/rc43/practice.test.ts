import {describe,it,expect} from "vitest";
import {SURAHS} from "../../zakaria-ai/quran/surahs";
import {makeQuestion,startSession,currentIndex,answerSession,advanceSession,reviewSession,sessionStats,type PracticeMode} from "./practice.mjs";
const modes:PracticeMode[]=["number","name","verses"];
describe("RC43 metadata practice",()=>{
 for(const mode of modes)it.each(Array.from({length:114},(_,i)=>i))(mode+" question %i",i=>{
  const q=makeQuestion(SURAHS,mode,i),s=SURAHS[i];
  expect(q.options).toHaveLength(4);expect(new Set(q.options).size).toBe(4);expect(q.options[i%4]).toBe(q.correct);
  expect(q.correct).toBe(mode==="number"?String(s.number):mode==="name"?s.englishName:String(s.numberOfAyahs));
  expect(q.source).toBe("https://quran.com/"+s.number);
 });
 it("revisits only incorrect and skipped answers and blocks duplicates",()=>{
  let s=startSession("number","first");expect(advanceSession(s)).toBe(s);
  for(let i=0;i<30;i++){const q=makeQuestion(SURAHS,"number",i);const choice=i===0?null:i===1?q.options.find(v=>v!==q.correct)!:q.correct;
   const next=answerSession(s,SURAHS,choice);expect(answerSession(next,SURAHS,choice)).toBe(next);s=advanceSession(next);}
  expect(currentIndex(s)).toBeNull();expect(sessionStats(s)).toEqual({correct:28,incorrect:1,skipped:1,answered:30,total:30});
  const review=reviewSession(s);expect(review.queue).toEqual([0,1]);expect(review.results).toEqual([]);
 });
 it("rejects invalid choices and supports a last-30 range",()=>{
  const s=startSession("name","last");expect(s.queue[0]).toBe(84);expect(s.queue[29]).toBe(113);
  expect(answerSession(s,SURAHS,"invalid")).toBe(s);expect(()=>makeQuestion(SURAHS,"name",114)).toThrow();
 });
});
