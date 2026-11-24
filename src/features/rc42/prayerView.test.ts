
import {describe,it,expect} from "vitest";
import {localUKDate,readPersonalPrayers,datedRows,prayerView,removePrayerRow,prayerPreferences} from "./prayerView";
import {prayerIdentity} from "../rc35/portablePrayers";
const raw=JSON.stringify({version:1,format:"12",favorite:"A",rows:[{mosque:"A",date:"2026-11-27",times:[["06:00","06:30"],["","",""].slice(0,2),["",""],["",""],["",""],["12:00","13:00"]]},{mosque:"A",date:"2026-11-28",times:Array.from({length:6},()=>["",""])}]});
describe("Personal congregation view",()=>{
 it("does not substitute beginning times for missing congregation",()=>{const rows=datedRows(readPersonalPrayers(raw),"2026-11-27","a");expect(rows).toHaveLength(1);const p=prayerView(rows[0],"12");expect(p[0]).toEqual({name:"Fajr",beginning:"6:00 am",congregation:"6:30 am"});expect(p[1].congregation).toBe("—")});
 it("does not show a neighbouring date",()=>expect(datedRows(readPersonalPrayers(raw),"2026-11-29","")).toEqual([]));
 it("rejects corrupt or invalid date input",()=>{expect(()=>readPersonalPrayers("{bad")).toThrow();expect(()=>datedRows(readPersonalPrayers(raw),"2026-02-30","")).toThrow()});
 it("uses London dates across BST midnight",()=>expect(localUKDate(new Date("2026-07-01T23:30:00Z"))).toBe("2026-07-02"));
});

describe("Personal prayer record management",()=>{
 it("removes only an exact saved row and keeps other records",()=>{const value=readPersonalPrayers(raw);const next=removePrayerRow(value,prayerIdentity(value.rows[0]));expect(next.rows).toEqual([value.rows[1]]);expect(value.rows).toHaveLength(2);expect(next.favorite).toBe(value.favorite)});
 it("refuses unknown deletion and unknown new favourite",()=>{const value=readPersonalPrayers(raw);expect(()=>removePrayerRow(value,"unknown")).toThrow();expect(()=>prayerPreferences(value,"24","Unknown")).toThrow()});
 it("changes display only, keeps original favourite after its rows disappear",()=>{const value=readPersonalPrayers(raw);const next=prayerPreferences(value,"24","A");expect(next.rows).toEqual(value.rows);expect(prayerPreferences({...next,rows:[]},"12","A").favorite).toBe("A")});
});
