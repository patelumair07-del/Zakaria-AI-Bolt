
import {describe,it,expect} from "vitest";
import {weeklyHandout} from "./weeklyHandout";
import {COURSES} from "../rc32/legacyRecords";
describe("Personal weekly handout",()=>{
 it.each(COURSES)("creates accessible seven-day plan data for %s",course=>{
 const plan=weeklyHandout(course,[true,false,true,false,true,false,false],30);
 expect(plan.days).toHaveLength(7);expect(plan.total).toBe(90);expect(plan.tasks).toHaveLength(3);expect(plan.days[1].minutes).toBe(0);
 });
 it("rejects invalid choices",()=>{expect(()=>weeklyHandout("bad" as never,[],30)).toThrow();expect(()=>weeklyHandout("hifz",[true],30)).toThrow();expect(()=>weeklyHandout("hifz",Array(7).fill(true),99)).toThrow()});
});
