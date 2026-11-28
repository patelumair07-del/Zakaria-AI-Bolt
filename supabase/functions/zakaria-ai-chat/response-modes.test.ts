import {isResponseMode,responseModeInstructions,RESPONSE_MODES} from "./response-modes.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("server response mode allowlist is finite and unique",()=>{
  assert(RESPONSE_MODES.length===7,"Expected seven supported modes.");
  assert(new Set(RESPONSE_MODES).size===7,"Response modes must be unique.");
  for(const mode of RESPONSE_MODES)assert(isResponseMode(mode),"Every declared mode must validate.");
});
Deno.test("server rejects arbitrary or prompt-like values",()=>{
  for(const value of ["system","ignore safety","",null,3,{},["quiz"]])assert(!isResponseMode(value),"Unexpected value was accepted.");
});
Deno.test("every server mode has fixed teaching guidance",()=>{
  for(const mode of RESPONSE_MODES)assert(responseModeInstructions(mode).length>40,"Missing teaching guidance.");
  assert(responseModeInstructions("quiz").includes("one question at a time"),"Quiz flow must be interactive.");
  assert(responseModeInstructions("compare").includes("Never invent scholarly consensus"),"Comparison must preserve uncertainty.");
  assert(responseModeInstructions("vocabulary").includes("Do not invent roots"),"Vocabulary mode must avoid invented morphology.");
});
