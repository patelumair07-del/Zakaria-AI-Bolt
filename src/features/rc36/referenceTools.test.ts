import {describe,it,expect} from "vitest";
import {findSurahs,verseLink,scholarDraft,QUESTION_TOPICS} from "./referenceTools";
import {SURAHS} from "../../zakaria-ai/quran/surahs";
describe("RC36 reference and private preparation",()=>{
 it("indexes 114 distinct surahs and matches numeric, Arabic and translated names",()=>{
  expect(findSurahs("")).toHaveLength(114);
  expect(new Set(SURAHS.map(s=>s.number)).size).toBe(114);
  expect(findSurahs("2").map(s=>s.number)).toEqual([2]);
  expect(findSurahs("البقرة").map(s=>s.number)).toContain(2);
  expect(findSurahs("The Cow").map(s=>s.number)).toContain(2);
 });
 it.each(SURAHS)("validates the exact boundary for surah $number",s=>{
  expect(verseLink(String(s.number),"1")).toBe("https://quran.com/"+s.number+":1");
  expect(verseLink(String(s.number),String(s.numberOfAyahs))).toBeTruthy();
  expect(verseLink(String(s.number),String(s.numberOfAyahs+1))).toBeNull();
 });
 it.each(["0","-1","01","1e2","1.2","1/2","https://evil.test"," 2","2 "])("rejects unsafe numeric input %s",value=>{
  expect(verseLink(value,"1")).toBeNull();expect(verseLink("2",value)).toBeNull();
 });
 it("prepares only explicit local draft fields",()=>{
  const draft=scholarDraft(QUESTION_TOPICS[0],"What should I ask?","","2:255");
  expect(draft).toContain("Not submitted, reviewed or answered by a scholar.");
  expect(draft).toContain("Reference to check: 2:255");
  expect(()=>scholarDraft("unknown","question","","")).toThrow();
  expect(()=>scholarDraft(QUESTION_TOPICS[0]," ","","")).toThrow();
  expect(()=>scholarDraft(QUESTION_TOPICS[0],"x".repeat(2001),"","")).toThrow();
 });
});

it("supports Arabic-Indic and Eastern Arabic-Indic search and verse inputs",()=>{expect(findSurahs("٢").map(s=>s.number)).toEqual([2]);expect(findSurahs("۲").map(s=>s.number)).toEqual([2]);expect(verseLink("٢","٢٥٥")).toBe("https://quran.com/2:255");expect(verseLink("۲","۲۸۷")).toBeNull();expect(verseLink("٠٢","١")).toBeNull()});

 it("distinguishes empty queries from punctuation-only queries and supports joined spellings",()=>{
 expect(findSurahs(" ")).toHaveLength(114);expect(findSurahs("!?")).toEqual([]);expect(findSurahs("albaqara").map(s=>s.number)).toContain(2);
 });
