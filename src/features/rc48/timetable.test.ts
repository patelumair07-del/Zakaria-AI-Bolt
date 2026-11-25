import {describe,it,expect} from "vitest";
import {parseRows,compareRows,coverage} from "./timetable.mjs";
import {canonicalPrayers,blankPrayers} from "../rc35/portablePrayers";
const line=(date:string,mosque="Test mosque",fajr="06:00")=>[mosque,date,"05:30",fajr,"12:30","13:00","15:00","15:30","17:00","17:10","19:00","19:30","",""].join("\t");
describe("RC48 personal timetable batch",()=>{
 it("preserves prior rows and distinguishes conflicts",()=>{const existing=parseRows(line("2026-11-25")),incoming=parseRows(line("2026-11-25","TEST MOSQUE","06:10")+"\n"+line("2026-11-26"));const prior=JSON.stringify(existing);const p=compareRows(existing,incoming);expect(p.newCount).toBe(1);expect(p.conflictCount).toBe(1);expect(p.items[0].changes).toEqual([{prayer:0,kind:"congregation",before:"06:00",after:"06:10"}]);expect(JSON.stringify(existing)).toBe(prior);expect(JSON.parse(canonicalPrayers({...blankPrayers(),rows:[...existing,...p.additions]})).rows).toHaveLength(2)});
 it("rejects duplicates and invalid dates",()=>{expect(()=>parseRows(line("2026-02-30"))).toThrow();expect(()=>parseRows(line("2026-11-25")+"\n"+line("2026-11-25","TEST MOSQUE"))).toThrow()});
 it("does not infer missing dates or times",()=>{const r=coverage(parseRows(line("2026-11-25")),"Test mosque","2026-11-25",7);expect(r.complete).toBe(1);expect(r.missing).toBe(6)});
});
