
import {describe,it,expect} from "vitest";
import {canonicalPrayers,blankPrayerTimes,blankPrayers,formatPrayerTime,validDate} from "./portablePrayers";
describe("RC23 portable prayer schema recovered from archive",()=>{
 const row={mosque:"Test mosque",date:"2026-11-27",times:blankPrayerTimes()};
 function value(rows:unknown[]){return {...blankPrayers(),rows}}
 it("preserves the original seven-key-compatible shape",()=>expect(JSON.parse(canonicalPrayers(value([row])))).toEqual(value([row])));
 it("rejects unknown fields, invalid dates and duplicate identities",()=>{
  expect(()=>canonicalPrayers({...value([row]),extra:true})).toThrow();
  expect(()=>canonicalPrayers(value([{...row,date:"2026-02-30"}]))).toThrow();
  expect(()=>canonicalPrayers(value([row,{...row,mosque:"TEST MOSQUE"}]))).toThrow();
 });
 it("separates beginning and congregation times and rejects weekday Jumuah",()=>{
  const reversed=blankPrayerTimes();reversed[0]=["07:00","06:00"];
  expect(()=>canonicalPrayers(value([{...row,times:reversed}]))).toThrow(/precede/);
  const friday=blankPrayerTimes();friday[5]=["12:00","13:00"];
  expect(()=>canonicalPrayers(value([{...row,date:"2026-11-24",times:friday}]))).toThrow(/Friday/);
 });
 it("rejects UK spring-forward gap, but accepts autumn repeated hour",()=>{
  const times=blankPrayerTimes();times[0]=["01:30","02:30"];
  expect(()=>canonicalPrayers(value([{...row,date:"2026-03-29",times}]))).toThrow(/clock change/);
  expect(()=>canonicalPrayers(value([{...row,date:"2026-10-25",times}]))).not.toThrow();
 });
 it("validates dates and renders 12/24 hour formats",()=>{
  expect(validDate("2026-02-29")).toBe(false);expect(validDate("2028-02-29")).toBe(true);
  expect(formatPrayerTime("00:00","12")).toBe("12:00 am");expect(formatPrayerTime("12:00","12")).toBe("12:00 pm");expect(formatPrayerTime("13:15","24")).toBe("13:15");
 });
});
