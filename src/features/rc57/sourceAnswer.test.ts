import {describe,it,expect} from "vitest";
import {runSourceAnswer} from "./runSourceAnswer";
import {sourceAnswer,studyDestination,answerReport,type Dependencies} from "./sourceAnswer.mjs";
import {SURAHS} from "../../zakaria-ai/quran/surahs";
import {SOURCE_DIRECTORY} from "../rc52/websiteSources.mjs";
describe("RC57 integrated source assistant",()=>{
 it.each(SURAHS)("checks actual boundaries for surah $number",s=>{expect(runSourceAnswer("quran",s.number+":"+s.numberOfAyahs).status).toBe("found");expect(runSourceAnswer("quran","1:1, "+s.number+":"+(s.numberOfAyahs+1)).references).toEqual([])});
 it("deduplicates Arabic digits and validates all references atomically",()=>{expect(runSourceAnswer("quran","١:١, 1:1").references).toEqual([{label:"1:1",url:"https://quran.com/1/1"}]);expect(runSourceAnswer("quran","1:1, 2:287").status).toBe("invalid")});
 it("rejects empty separators and accepts Arabic comma",()=>{for(const q of ["1:1,,2:1",",1:1","1:1;"])expect(runSourceAnswer("quran",q).status).toBe("invalid");expect(runSourceAnswer("quran","١:١،2:255").references).toHaveLength(2)});
 it("returns no invented religious answer from the empty library",()=>{const r=runSourceAnswer("reviewed","prayer");expect(r.status).toBe("unavailable");expect(r.records).toEqual([])});
 it("uses existing directory and safe learning routes",()=>{expect(runSourceAnswer("website","salaat timetable").websiteIds).toContain("timetable");expect(runSourceAnswer("study","Hifz revision").studyIds.map(studyDestination)).toContainEqual({label:"Learning Goals · Hifz and Madrasah",path:"/learning-goals"})});
 it("keeps copied reports separate from generated answers",()=>{expect(answerReport(runSourceAnswer("quran","2:255"),SOURCE_DIRECTORY)).toContain("Reference navigation only: 2:255")});
 it("refuses injected reference URL",()=>{const deps:Dependencies={retrieve:()=>({status:"unavailable",documents:[],message:"",categoriesSearched:[]}),reference:()=>({surah:1,first:1,last:1,label:"1:1",url:"https://evil.test"}),website:()=>({status:"matched",ids:[]}),websiteIds:[]};expect(sourceAnswer({mode:"quran",query:"1:1"},deps).status).toBe("invalid")});
});
