import {describe,it,expect} from "vitest";
import {RC31_ROUTE_IDS,NATIVE_TOOL_PATHS,VERIFIED_RC31_NATIVE_ROUTES,isRecognisedLegacyRoute,destinationFor,legacyDestination} from "./route-registry";
describe("RC31 legacy feature-parity ledger",()=>{
 it("retains the complete and unique list of 24 legacy identities",()=>{expect(RC31_ROUTE_IDS).toHaveLength(24);expect(new Set(RC31_ROUTE_IDS).size).toBe(24)});
 it("recognises the original routes and rejects unrelated new routes",()=>{for(const id of RC31_ROUTE_IDS)expect(isRecognisedLegacyRoute(id)).toBe(true);expect(isRecognisedLegacyRoute("today")).toBe(false)});
 it("never counts additional native tools as legacy parity",()=>{expect(NATIVE_TOOL_PATHS).toEqual(["/today","/revision","/progress","/roadmap"]);expect(VERIFIED_RC31_NATIVE_ROUTES).toEqual([])});
});

describe("RC35 canonical navigation",()=>{
 it.each(RC31_ROUTE_IDS)("resolves %s to a known destination",(id)=>{
  expect(legacyDestination("/"+id)).toBe(id);
  expect(legacyDestination("/","#/tab/"+id)).toBe(id);
  expect(destinationFor(id)).toMatch(/^\//);
 });
 it("keeps the original Help destination separate from encrypted backups",()=>{expect(legacyDestination("/help")).toBe("help");expect(destinationFor("help")).toBe("/help");expect(legacyDestination("/backup")).toBeNull()});
 it("rejects arbitrary hashes and routes",()=>{
  expect(legacyDestination("/","#/tab/https://example.org")).toBeNull();
  expect(legacyDestination("/unknown")).toBeNull();
  expect(legacyDestination("/daily-reflection")).toBe("daily-deen");
  expect(legacyDestination("/community")).toBe("updates");
 });
});
