
import {describe,it,expect} from "vitest";
import {reviewStudyChanges} from "./studyReview";
import {blankStudy} from "../rc32/legacyRecords";
describe("Explicit before and after review of personal plans",()=>{
 it("reports only changed checklist and duration fields",()=>{
  const draft=blankStudy();draft.done[0]=true;draft.mins[1]=30;
  expect(reviewStudyChanges("hifz",null,draft)).toEqual([
   {task:"Sabaq — new portion",beforeDone:false,afterDone:true,beforeMinutes:15,afterMinutes:15},
   {task:"Sabqi — recent revision",beforeDone:false,afterDone:false,beforeMinutes:15,afterMinutes:30}
  ]);
 });
 it("has no changes for equivalent saved values and rejects malformed baselines",()=>{
  expect(reviewStudyChanges("alim",JSON.stringify(blankStudy()),blankStudy())).toEqual([]);
  expect(()=>reviewStudyChanges("alim","{broken",blankStudy())).toThrow();
 });
});
