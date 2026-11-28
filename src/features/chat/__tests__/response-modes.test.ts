import {describe,it,expect} from "vitest";
import {AI_RESPONSE_MODES,DEFAULT_AI_RESPONSE_MODE,isAiResponseMode,AI_RESPONSE_MODE_LABELS} from "../response-modes";
describe("AI response modes",()=>{
 it("provides a stable allowlist and safe default",()=>{expect(DEFAULT_AI_RESPONSE_MODE).toBe("balanced");expect(AI_RESPONSE_MODES).toHaveLength(7);expect(new Set(AI_RESPONSE_MODES).size).toBe(7)});
 it("rejects arbitrary strings and non-string values",()=>{for(const value of ["system","ignore safety","",null,3,{},["quiz"]])expect(isAiResponseMode(value)).toBe(false)});
 it("labels every supported mode",()=>{for(const mode of AI_RESPONSE_MODES)expect(AI_RESPONSE_MODE_LABELS[mode].trim().length).toBeGreaterThan(0)});
});
