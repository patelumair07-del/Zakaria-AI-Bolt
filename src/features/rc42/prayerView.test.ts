
import {describe,it,expect} from "vitest";
import {localUKDate,readPersonalPrayers,datedRows,prayerView} from "./prayerView";
const raw=JSON.stringify({version:1,format:"12",favorite:"A",rows:[{mosque:"A",date:"2026-11-27",times:[["06:00","06:30"],["","",""].slice(0,2),["",""],["",""],["",""],["12:00","13:00"]]},{mosque:"A",date:"2026-11-28",times:Array.from({length:6},()=>["",""])}]});
describe("Personal congregation view",()=>{
 it("does not substitute beginning times for missing congregation",()=>{const rows=datedRows(readPersonalPrayers(raw),"2026-11-27","a");expect(rows).toHaveLength(1);const p=prayerView(rows[0],"12");expect(p[0]).toEqual({name:"Fajr",beginning:"6:00 am",congregation:"6:30 am"});expect(p[1].congregation).toBe("—")});
 it("does not show a neighbouring date",()=>expect(datedRows(readPersonalPrayers(raw),"2026-11-29","")).toEqual([]));
 it("rejects corrupt or invalid date input",()=>{expect(()=>readPersonalPrayers("{bad")).toThrow();expect(()=>datedRows(readPersonalPrayers(raw),"2026-02-30","")).toThrow()});
 it("uses London dates across BST midnight",()=>expect(localUKDate(new Date("2026-07-01T23:30:00Z"))).toBe("2026-07-02"));
});
