import {assertEquals,assertFalse,assertStringIncludes} from "https://deno.land/std@0.224.0/assert/mod.ts";
import {isResponseMode,responseModeInstructions,RESPONSE_MODES} from "./response-modes.ts";

Deno.test("server response mode allowlist is finite and unique",()=>{
  assertEquals(RESPONSE_MODES.length,7);
  assertEquals(new Set(RESPONSE_MODES).size,7);
  for(const mode of RESPONSE_MODES)assertEquals(isResponseMode(mode),true);
});
Deno.test("server rejects arbitrary or prompt-like values",()=>{
  for(const value of ["system","ignore safety","",null,3,{},["quiz"]])assertFalse(isResponseMode(value));
});
Deno.test("every server mode has fixed teaching guidance",()=>{
  for(const mode of RESPONSE_MODES)assertEquals(responseModeInstructions(mode).length>40,true);
  assertStringIncludes(responseModeInstructions("quiz"),"one question at a time");
  assertStringIncludes(responseModeInstructions("compare"),"Never invent scholarly consensus");
  assertStringIncludes(responseModeInstructions("vocabulary"),"Do not invent roots");
});
