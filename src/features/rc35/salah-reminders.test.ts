
import {describe,it,expect} from "vitest";
import {freshSalahDraft,localDay,dueSalah,validSetupCount,validTime,londonClock} from "./salah-reminders";
describe("Recovered manual Salah helper",()=>{
 it("never supplies default prayer times",()=>{expect(validSetupCount(freshSalahDraft())).toBe(0);expect(dueSalah(freshSalahDraft(),new Date("2026-11-24T12:00:00Z"))).toEqual([])});
 it("uses UK calendar and DST rather than computer timezone",()=>{
  expect(londonClock(new Date("2026-07-01T23:30:00Z"))).toEqual({day:"2026-07-02",time:"00:30"});
  expect(localDay(new Date("2026-11-24T23:30:00Z"))).toBe("2026-11-24");
 });
 it("requires confirmation and a valid time",()=>{
  const d=freshSalahDraft();d.Fajr={time:"06:00",confirmed:true};d.Dhuhr={time:"06:00",confirmed:false};
  expect(dueSalah(d,new Date("2026-07-01T05:00:00Z"))).toEqual(["Fajr"]);
  expect(validSetupCount(d)).toBe(1);
  for(const v of ["24:00","06:60","6:00",""])expect(validTime(v)).toBe(false);
 });
});
