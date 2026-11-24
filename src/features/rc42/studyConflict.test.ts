
import {describe,it,expect} from "vitest";
import {compareStudyConflict} from "./studyConflict";
import {blankStudy,COURSES} from "../rc32/legacyRecords";
describe("Study record conflict comparison",()=>{
 it.each(COURSES)("separates baseline, saved state and unsaved draft for %s",course=>{
 const base=blankStudy(),latest={...base,done:[true,false,false]},draft={...base,mins:[30,15,15]};const result=compareStudyConflict(course,JSON.stringify(base),JSON.stringify(latest),draft);
 expect(result[0].changedSaved).toBe(true);expect(result[0].changedDraft).toBe(true);expect(result[0].current.done).toBe(true);expect(result[0].local.minutes).toBe(30);expect(result[1].changedSaved).toBe(false);
 });
 it("does not invent current values for corrupt records",()=>expect(()=>compareStudyConflict("hifz",null,"{bad",blankStudy())).toThrow());
});

it("bounds oversized records before parsing",()=>expect(()=>compareStudyConflict("hifz"," ".repeat(1025),null,blankStudy())).toThrow(/Oversized/));
