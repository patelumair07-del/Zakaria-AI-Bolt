
import {describe,it,expect} from "vitest";
import {DUAS,REFLECTIONS,CATEGORIES,filterDuas,dayIndex,quranSourceValid,readDuaPreferences,changeCounter,saveDuaPreferences,DUA_PREF_KEY} from "./learning";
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

describe("Explicit original dua preference saves",()=>{
 function store(raw:string|null){let saved=raw;return {getItem:()=>saved,setItem:(_k:string,v:string)=>{saved=v},removeItem:()=>{saved=null}}}
 const raw=JSON.stringify({favoriteIds:["unknown-future-id","increase-knowledge"],completedDayKeys:["2026-11-23","2026-11-24"],showTransliteration:true});
 it("keeps unknown future IDs and original completion dates",()=>{
  const s=store(raw);const next=saveDuaPreferences(s,raw,[],false);expect(JSON.parse(next)).toEqual({favoriteIds:["unknown-future-id"],completedDayKeys:["2026-11-23","2026-11-24"],showTransliteration:false});
 });
 it("blocks stale state and unknown schema fields",()=>{
  const s=store(raw);expect(()=>saveDuaPreferences(s,null,[],true)).toThrow(/another tab/);expect(s.getItem()).toBe(raw);
  const unsupported=JSON.stringify({...JSON.parse(raw),future:true});expect(()=>saveDuaPreferences(store(unsupported),unsupported,[],false)).toThrow(/Unsupported/);
 });
 it("rolls back a mutation-then-throw",()=>{
  const s=store(raw);let first=true;const bad={...s,setItem:(k:string,v:string)=>{s.setItem(k,v);if(first){first=false;throw Error("injected")}}};
  expect(()=>saveDuaPreferences(bad,raw,[],false)).toThrow(/restored/);expect(s.getItem()).toBe(raw);
 });
 it("does not overwrite newer concurrent bytes during rollback",()=>{
  const s=store(raw);const bad={...s,setItem:(k:string)=>{s.setItem(k,"newer bytes");throw Error("injected")}};
  expect(()=>saveDuaPreferences(bad,raw,[],false)).toThrow(/could not be confirmed/);expect(s.getItem()).toBe("newer bytes");
 });
 it("creates the recovered three-field format only after explicit save",()=>{
  const s=store(null);expect(s.getItem()).toBeNull();saveDuaPreferences(s,null,["increase-knowledge"],true);expect(JSON.parse(s.getItem()!)).toEqual({favoriteIds:["increase-knowledge"],completedDayKeys:[],showTransliteration:true});expect(DUA_PREF_KEY).toBe("zakaria-ai.daily-dua.preferences.v1");
 });
});
