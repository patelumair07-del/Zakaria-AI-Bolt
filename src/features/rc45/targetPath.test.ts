import {describe,it,expect} from "vitest";
import {BASELINE,TARGET,TARGET_GATES,validateTargetPath} from "./targetPath";
import {IP_PERCENT,LPR_PERCENT} from "../rc32/progress-rubric";
describe("RC45 milestone targets",()=>{
 it("keeps the current scores and separates hypothetical target allocations",()=>{expect({IP:IP_PERCENT,LPR:LPR_PERCENT}).toEqual(BASELINE);expect(validateTargetPath()).toEqual(TARGET);expect(TARGET).toEqual({IP:85,LPR:50})});
 it("does not award committee permission by default",()=>expect(TARGET_GATES.some(g=>g.metric==="LPR"&&g.id==="permission")).toBe(false));
});
