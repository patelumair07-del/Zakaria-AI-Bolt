
import {describe,it,expect} from "vitest";
import {DUAS,REFLECTIONS,CATEGORIES,filterDuas,dayIndex,quranSourceValid,readDuaPreferences,changeCounter} from "./learning";
describe("Recovered educational content",()=>{
 it("keeps the complete recovered catalogue",()=>{expect(DUAS).toHaveLength(36);expect(REFLECTIONS).toHaveLength(7);expect(new Set(DUAS.map(d=>d.id)).size).toBe(DUAS.length);expect(CATEGORIES).toHaveLength(8)});
 it.each(DUAS)("validates reference range for $id",d=>{expect(quranSourceValid(d.source)).toBe(true);expect(d.arabic.trim()).not.toBe("")});
 it.each(REFLECTIONS)("validates reflection link %#",d=>expect(quranSourceValid(d.quran.source)).toBe(true));
 it("filters favourites and categories",()=>{expect(filterDuas("knowledge","all",[]).some(d=>d.id==="increase-knowledge")).toBe(true);expect(filterDuas("","all",["increase-knowledge"],true).map(d=>d.id)).toEqual(["increase-knowledge"]);expect(filterDuas("zz-no-match","all",[])).toEqual([])});
 it("rejects invalid ranges and foreign URLs",()=>{for(const s of ["https://evil.test/1/1","https://quran.com/1/8","https://quran.com/1/7-1","https://quran.com/2/1?x=1"])expect(quranSourceValid(s)).toBe(false)});
 it("rotates by London day",()=>{expect(dayIndex(new Date("2026-07-01T23:30:00Z"),365)).toBe(dayIndex(new Date("2026-07-02T12:00:00Z"),365));expect(dayIndex(new Date("2026-01-01T00:00:00Z"),7)).toBe(0)});
 it("reads existing preferences without writing",()=>{expect(readDuaPreferences(JSON.stringify({favoriteIds:["increase-knowledge","unknown"],completedDayKeys:["2026-11-24"],showTransliteration:false}))).toEqual({favorites:["increase-knowledge"],transliteration:false,warning:""});expect(readDuaPreferences("{broken").warning).toContain("not modified")});
 it("bounds counters",()=>{expect(changeCounter(0,-1)).toBe(0);expect(changeCounter(99999,1)).toBe(99999);expect(changeCounter(3,-1)).toBe(2)});
});
